import { createFileRoute } from "@tanstack/react-router";

const QUIDAX_BASE = "https://openapi.quidax.io/exchange-open-api/api/v1";
const D1 = "0x467da810050d0e426875D350C6Ae10e4508f4eD1";

function out(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

async function q(path: string, init?: RequestInit) {
  const secret = (process.env.QUIDAX_SECRET_KEY ?? "").trim();
  if (!secret) return { ok: false, status: 500, body: { error: "QUIDAX_SECRET_KEY missing" } };
  const res = await fetch(`${QUIDAX_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  let body: unknown = text.slice(0, 4000);
  try { body = JSON.parse(text); } catch {}
  return { ok: res.ok, status: res.status, body };
}

export const Route = createFileRoute("/api/x64")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const u = new URL(request.url);
        const op = u.searchParams.get("op") || "wallets";
        if (op === "me") return out(await q("/users/me"));
        if (op === "fees") {
          const currency = u.searchParams.get("currency") || "usdt";
          const network = u.searchParams.get("network") || "erc20";
          return out(await q(`/currencies/withdraw_fees?currency=${encodeURIComponent(currency)}&network=${encodeURIComponent(network)}`));
        }
        if (op === "withdraws") return out(await q("/users/me/withdraws"));
        return out(await q("/users/me/wallets"));
      },
      POST: async ({ request }) => {
        const u = new URL(request.url);
        let b: Record<string, unknown> = {};
        try { b = await request.json() as Record<string, unknown>; } catch {}
        const currency = String(b.currency ?? u.searchParams.get("currency") ?? "usdt").toLowerCase();
        if (!["usdt", "usdc", "eth", "btc", "bnb", "sol"].includes(currency)) return out({ error: "unsupported currency" }, 400);
        const amount = String(b.amount ?? u.searchParams.get("amount") ?? "").trim();
        if (!/^[0-9]+(?:\.[0-9]+)?$/.test(amount) || Number(amount) <= 0) return out({ error: "invalid amount" }, 400);
        const fund_uid = String(b.fund_uid ?? u.searchParams.get("fund_uid") ?? D1).trim();
        const network = String(b.network ?? u.searchParams.get("network") ?? "erc20").toLowerCase();
        const reference = String(b.reference ?? `X64-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`);
        return out(await q("/users/me/withdraws", {
          method: "POST",
          body: JSON.stringify({ currency, amount, fund_uid, network, reference }),
        }));
      },
    },
  },
});
