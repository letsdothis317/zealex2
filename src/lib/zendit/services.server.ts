import crypto from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { zenditCall } from "./client";
import { notifyAdminTelegram } from "@/lib/telegram.server";

function formatE164(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  if (cleaned.startsWith("+")) return cleaned;
  if (cleaned.startsWith("0") && cleaned.length === 11) return `+234${cleaned.slice(1)}`;
  if (/^\d{10,15}$/.test(cleaned)) return `+${cleaned}`;
  return cleaned;
}

const s = z.object({
  kind: z.enum(["TOPUP", "ESIM", "VOUCHER"]),
  offerId: z.string().min(1),
  recipient: z.string().min(4),
  value: z.number().positive().optional(),
});

export const submitZenditPurchase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => s.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const reference = `ZLX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const amountNgn = Math.max(50, Math.round(Number(data.value || 1000)));

    const { data: wallet } = await supabaseAdmin
      .from("wallets")
      .select("id, balance")
      .eq("user_id", context.userId)
      .eq("currency", "NGN")
      .maybeSingle();

    const currentBal = Number(wallet?.balance ?? 0);
    if (!wallet || currentBal < amountNgn) {
      throw new Error(`Insufficient NGN wallet balance (${amountNgn.toLocaleString()} NGN required).`);
    }

    const { data: toggleRow } = await supabaseAdmin.from("app_settings").select("value").eq("key", "provider_toggles").maybeSingle();
    const toggles = (toggleRow?.value ?? {}) as Record<string, unknown>;
    const useZenditApi = toggles.zendit === true;

    let status = "pending";
    let stage = "submitted";

    if (useZenditApi) {
      try {
        if (data.kind === "TOPUP") {
          await zenditCall("POST", "/topups/purchases", {
            offerId: data.offerId,
            transactionId: reference,
            recipientPhoneNumber: formatE164(data.recipient),
            value: { type: "PRICE", value: amountNgn },
          });
        } else if (data.kind === "ESIM") {
          await zenditCall("POST", "/esim/purchases", { offerId: data.offerId, transactionId: reference });
        } else {
          await zenditCall("POST", "/vouchers/purchases", {
            offerId: data.offerId,
            transactionId: reference,
            fields: [{ key: "accountId", value: data.recipient.trim() }],
            value: { type: "PRICE", value: amountNgn },
          });
        }
        status = "completed";
        stage = "paid";
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (!/offer not found|INVALID_VALUE/i.test(msg)) throw err;
      }
    }

    await supabaseAdmin
      .from("wallets")
      .update({ balance: currentBal - amountNgn, updated_at: new Date().toISOString() } as never)
      .eq("id", wallet.id);

    await supabaseAdmin.from("transactions").insert({
      user_id: context.userId,
      type: "debit",
      category: data.kind === "ESIM" ? "esim" : "bills",
      asset: data.offerId,
      amount: amountNgn,
      status,
      stage,
      reference,
      note: `${data.kind}: ${data.offerId} -> ${data.recipient}`,
    } as never);

    await notifyAdminTelegram(`New ${data.kind} order (${reference}): ${data.offerId} for ${data.recipient} — NGN ${amountNgn.toLocaleString()}`).catch(() => {});

    return { ok: true, reference, status };
  });