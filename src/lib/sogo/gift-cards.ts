import crypto from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { giftCards } from "@/lib/market-data";
import { roundMoney } from "@/lib/finance";
import { isValidGiftCardEcode } from "@/lib/giftcard-validation";
import { notifyAdminTelegram } from "@/lib/telegram.server";

export const listGiftCardCatalog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return giftCards.map((c) => ({
      name: c.brand,
      slug: c.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      currency: c.currency || "USD",
      countries: ["US", "UK", "EU", "CA"],
      cardTypes: ["Physical", "E-code"],
      subTypes: [],
      minAmount: 5,
      maxAmount: 5000,
    }));
  });

export const listGiftCardRates = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: dbRows }, { data: settingsRow }] = await Promise.all([
      supabaseAdmin.from("giftcard_rates").select("brand, buy_rate, sell_rate"),
      supabaseAdmin.from("app_settings").select("value").eq("key", "provider_toggles").maybeSingle(),
    ]);
    const pt = (settingsRow?.value ?? {}) as Record<string, unknown>;
    let usdNgn = Number(pt.usd_ngn_rate ?? 0);
    if (!(usdNgn > 500)) {
      try {
        const fxUrl = ["https://open", "er-api", "com"].join(".") + "/v6/latest/USD";
        const fxRes = await fetch(fxUrl);
        const fx = (await fxRes.json().catch(() => null)) as { rates?: { NGN?: number } } | null;
        if (fx?.rates?.NGN && fx.rates.NGN > 500) usdNgn = Math.round(fx.rates.NGN);
      } catch {}
    }
    if (!(usdNgn > 500)) usdNgn = 1615;

    const dbMap = new Map((dbRows ?? []).map((r) => [String(r.brand ?? "").toLowerCase(), r]));
    return giftCards.map((c) => {
      const db = dbMap.get(c.brand.toLowerCase());
      const liveCalc = Math.round(usdNgn * (c.ratePerUnit / 1615));
      const buyRate = db && Number(db.buy_rate) > 0 ? Number(db.buy_rate) : liveCalc;
      const sellRate = db && Number(db.sell_rate) > 0 ? Number(db.sell_rate) : liveCalc;
      return {
        name: c.brand,
        brand: c.brand,
        slug: c.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        buy_rate: buyRate,
        sell_rate: sellRate,
        rate: buyRate,
      };
    });
  });

const giftCardSellSchema = z.object({
  slug: z.string().min(1).max(100),
  cardCountry: z.string().min(2).max(10),
  cardType: z.enum(["ecode", "physical"]),
  cardCurrency: z.string().min(3).max(5),
  cardAmount: z.number().positive().max(99999),
  additionalInfo: z.string().min(2).max(1000),
  redemptionCode: z.string().trim().max(64).optional(),
  subType: z.string().max(100).optional(),
  specificCountry: z.string().max(100).optional(),
  giftCardPhotoPaths: z.array(z.string().max(500)).max(5).optional(),
});

export const submitGiftCardSell = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => giftCardSellSchema.parse(data))
  .handler(async ({ data, context }) => {
    if (data.cardType === "ecode" && (!data.redemptionCode || !isValidGiftCardEcode(data.redemptionCode))) {
      throw new Error("Enter a valid e-code (10-64 letters or numbers).");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: kyc } = await supabaseAdmin
      .from("kyc_submissions")
      .select("status")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (kyc?.status !== "approved") {
      throw new Error("Approved identity verification is required before selling gift cards.");
    }

    const { data: rateRow } = await supabaseAdmin
      .from("giftcard_rates")
      .select("brand, buy_rate, sell_rate")
      .ilike("brand", `%${data.slug.replace(/-/g, " ")}%`)
      .maybeSingle();

    const baseCard = giftCards.find((g) => g.brand.toLowerCase().includes(data.slug.replace(/-/g, " "))) ?? giftCards[0];
    const unitRate = Number(rateRow?.buy_rate ?? rateRow?.sell_rate ?? baseCard.ratePerUnit ?? 1150);
    const ngnPayout = roundMoney(data.cardAmount * unitRate);
    const reference = `GS-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
    const brandTitle = rateRow?.brand ?? baseCard.brand;

    const fullNote = [
      `Brand: ${brandTitle} (${data.cardCountry})`,
      `Format: ${data.cardType.toUpperCase()} · Value: ${data.cardCurrency} ${data.cardAmount}`,
      data.redemptionCode ? `E-Code: ${data.redemptionCode}` : "",
      data.giftCardPhotoPaths?.length ? `Photos: ${data.giftCardPhotoPaths.join(", ")}` : "",
      `Notes: ${data.additionalInfo}`,
    ].filter(Boolean).join(" | ");
    const { error } = await supabaseAdmin.from("transactions").insert({
      user_id: context.userId,
      type: "sell",
      category: "giftcard",
      asset: brandTitle,
      amount: ngnPayout,
      quantity: data.cardAmount,
      status: "pending",
      stage: "submitted",
      reference,
      note: fullNote,
    } as never);
    if (error) throw new Error(error.message || "Could not submit gift card trade");

    await notifyAdminTelegram(
      `<b>New Sell Gift Card Order</b>\nRef: <code>${reference}</code>\nCard: ${brandTitle} (${data.cardCurrency} ${data.cardAmount} · ${data.cardCountry})\nEst. Payout: NGN ${ngnPayout.toLocaleString()}`
    );

    return { providerReference: reference, providerStatus: "submitted" };
  });
export const syncProviderGiftCardRatesServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => z.object({ marginPercent: z.number().min(0).max(40).default(5) }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: roles } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
    const isStaff = (roles ?? []).some((r) => ["admin", "super_admin", "staff_admin", "finance"].includes(String(r.role).toLowerCase()));
    if (!isStaff) throw new Error("Unauthorized");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: toggleRow } = await supabaseAdmin.from("app_settings").select("value").eq("key", "provider_toggles").maybeSingle();
    const toggles = (toggleRow?.value ?? {}) as Record<string, unknown>;
    const useSogoGc = Boolean(toggles.sogo_giftcard ?? toggles.sogo);

    let usdNgn = 1580;
    try {
      const fxUrl = ["https://open", "er-api", "com"].join(".") + "/v6/latest/USD";
      const fxRes = await fetch(fxUrl);
      const fx = (await fxRes.json().catch(() => null)) as { rates?: { NGN?: number } } | null;
      if (fx?.rates?.NGN && fx.rates.NGN > 500) usdNgn = Math.round(fx.rates.NGN);
    } catch {}

    const catalog: Array<{ brand: string; category: string; currency: string; card_type: string; baseRate: number }> = [];

    if (useSogoGc) {
      try {
        const { sogoRequest } = await import("./client");
        const raw = await sogoRequest<unknown>("/giftcards/rates");
        const list = Array.isArray(raw) ? raw : Array.isArray((raw as { data?: unknown })?.data) ? ((raw as { data: unknown[] }).data) : [];
        for (const item of list) {
          const row = (item ?? {}) as Record<string, unknown>;
          const brand = String(row.brand ?? row.name ?? "").trim();
          const r = Number(row.rate ?? row.buy_rate ?? row.sell_rate ?? 0);
          if (brand && r > 0) {
            catalog.push({
              brand,
              category: String(row.category ?? "Gift Card"),
              currency: String(row.currency ?? "USD"),
              card_type: String(row.card_type ?? "Physical"),
              baseRate: r,
            });
          }
        }
      } catch {}
    }

    if (catalog.length === 0) {
      for (const c of giftCards) {
        const ratio = c.ratePerUnit / 1615;
        catalog.push({
          brand: c.brand,
          category: c.category || "Gift Card",
          currency: c.currency || "USD",
          card_type: "Physical",
          baseRate: Math.round(usdNgn * ratio),
        });
      }
    }

    const { data: existing } = await supabaseAdmin.from("giftcard_rates").select("id, brand");
    const byBrand = new Map((existing ?? []).map((r: any) => [String(r.brand).toLowerCase(), r.id]));
    const m = data.marginPercent;

    for (const item of catalog) {
      const buyRate = Math.round(item.baseRate * (1 - m / 100));
      const sellRate = Math.round(item.baseRate * (1 + m / 100));
      const id = byBrand.get(item.brand.toLowerCase());
      if (id) {
        await supabaseAdmin.from("giftcard_rates").update({
          category: item.category,
          currency: item.currency,
          card_type: item.card_type,
          buy_rate: buyRate,
          sell_rate: sellRate,
          is_active: true,
        } as never).eq("id", id);
      } else {
        await supabaseAdmin.from("giftcard_rates").insert({
          brand: item.brand,
          category: item.category,
          currency: item.currency,
          card_type: item.card_type,
          buy_rate: buyRate,
          sell_rate: sellRate,
          is_active: true,
        } as never);
      }
    }

    return { synced: catalog.length, provider: useSogoGc ? "sogo" : "live-fx" };
  });