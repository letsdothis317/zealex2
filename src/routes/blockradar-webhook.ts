import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { fetchCryptoMarketData } from "@/lib/crypto-market.functions";
import { notifyAdminTelegram } from "@/lib/telegram.server";

export const Route = createFileRoute("/blockradar-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text();
        const secret = (process.env.BLOCKRADAR_WEBHOOK_SECRET ?? process.env.BLOCKRADAR_API_KEY ?? "").trim();
        const sig = (request.headers.get("x-blockradar-signature") ?? "").trim();
        if (!secret || !sig) {
          return new Response("Missing webhook signature", { status: 401 });
        }
        const expected = crypto.createHmac("sha512", secret).update(rawBody).digest("hex");
        const sigBuf = Buffer.from(sig, "utf8");
        const expBuf = Buffer.from(expected, "utf8");
        if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
          return new Response("Invalid signature", { status: 401 });
        }

        const payload = JSON.parse(rawBody || "{}") as Record<string, any>;
        const event = String(payload.event ?? "").toLowerCase();
        if (event !== "deposit.success") {
          return new Response(JSON.stringify({ ok: true, ignored: event }), { status: 200 });
        }

        const data = (payload.data ?? {}) as Record<string, any>;
        const addrMeta = (data.address?.metadata ?? data.metadata ?? {}) as Record<string, any>;
        const userId = String(addrMeta.user_id ?? "").trim();
        const txRef = String(data.reference || data.hash || data.id || `br_${Date.now()}`).trim();
        const asset = String(data.asset?.symbol || addrMeta.asset || "USDT").toUpperCase();
        const network = String(data.blockchain?.name || addrMeta.network || "");
        const cryptoAmt = Number(data.amount ?? 0);

        if (!userId || !(cryptoAmt > 0)) {
          return new Response(JSON.stringify({ ok: true, skipped: "missing_user_or_amount" }), { status: 200 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const { data: existing } = await supabaseAdmin
          .from("transactions")
          .select("id")
          .eq("reference", txRef)
          .maybeSingle();
        if (existing) {
          return new Response(JSON.stringify({ ok: true, duplicate: true }), { status: 200 });
        }

        const [{ data: marginRow }, { data: rateRow }, spot] = await Promise.all([
          supabaseAdmin.from("app_settings").select("value").eq("key", "crypto_margins").maybeSingle(),
          supabaseAdmin.from("crypto_rates").select("buy_rate").ilike("symbol", asset).maybeSingle(),
          fetchCryptoMarketData(),
        ]);

        const margins = (marginRow?.value ?? {}) as Record<string, number>;
        const marginPct = Number(margins[asset] ?? 2);
        const liveSpotNgn = spot.prices.find((p) => p.symbol.toUpperCase() === asset)?.ngn ?? 0;
        const zealexRate =
          liveSpotNgn > 0
            ? Math.round(liveSpotNgn * (1 - marginPct / 100))
            : Number(rateRow?.buy_rate ?? 0);

        const ngnPayout = Math.round(cryptoAmt * zealexRate * 100) / 100;
        if (!(ngnPayout > 0)) {
          return new Response(JSON.stringify({ ok: false, error: "rate_unavailable" }), { status: 200 });
        }

        const { data: wallet } = await supabaseAdmin
          .from("wallets")
          .select("id, balance")
          .eq("user_id", userId)
          .eq("currency", "NGN")
          .maybeSingle();

        if (wallet) {
          await supabaseAdmin
            .from("wallets")
            .update({ balance: Number(wallet.balance || 0) + ngnPayout, updated_at: new Date().toISOString() } as never)
            .eq("id", wallet.id);
        } else {
          await supabaseAdmin.from("wallets").insert({ user_id: userId, currency: "NGN", balance: ngnPayout } as never);
        }

        await supabaseAdmin.from("transactions").insert({
          user_id: userId,
          type: "sell",
          category: "crypto",
          asset,
          amount: ngnPayout,
          quantity: cryptoAmt,
          status: "completed",
          stage: "paid",
          reference: txRef,
          note: `Auto-settled ${cryptoAmt} ${asset} (${network}) via Blockradar @ NGN ${zealexRate.toLocaleString()}`,
        } as never);

        await supabaseAdmin.from("notifications").insert({
          user_id: userId,
          title: `${asset} deposit credited instantly`,
          body: `Your deposit of ${cryptoAmt} ${asset} has been confirmed and NGN ${ngnPayout.toLocaleString()} credited to your wallet.`,
          category: "crypto",
        } as never);

        await notifyAdminTelegram(`Auto-Credited Blockradar ${cryptoAmt} ${asset} -> NGN ${ngnPayout.toLocaleString()} (Ref: ${txRef})`).catch(() => {});

        return new Response(JSON.stringify({ ok: true, credited: ngnPayout }), { status: 200 });
      },
    },
  },
});