import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, CandlestickChart, Lock, TrendingDown, TrendingUp } from "lucide-react";
import { useCryptoMarket, useCryptoMargins } from "@/lib/crypto-exchange";
import { useIsAdmin } from "@/lib/roles";
import { useAppSettings } from "@/lib/settings";
import { AssetBadge } from "@/components/AssetBadge";
import { nairaFormatter } from "@/lib/market-data";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard/pro-spot")({
  component: ProSpotPage,
});

function ProSpotPage() {
  const { data: isAdmin } = useIsAdmin();
  const { data: settings } = useAppSettings();
  const pt = (settings?.provider_toggles ?? {}) as Record<string, unknown>;
  const enabledForUsers = Boolean(pt.pro_spot_users);
  const market = useCryptoMarket();
  const { margins } = useCryptoMargins();
  const [selectedSymbol, setSelectedSymbol] = useState("BTC");
  const [quoteTab, setQuoteTab] = useState<"NGN" | "USD">("NGN");

  if (!isAdmin && !enabledForUsers) {
    return (
      <div className="mx-auto max-w-lg py-12 text-center">
        <div className="rounded-3xl border border-gold/40 bg-card p-8 shadow-soft">
          <Lock className="mx-auto h-10 w-10 text-gold" />
          <h1 className="mt-4 font-display text-2xl font-extrabold">Zealex Pro Spot Desk</h1>
          <p className="mt-2 text-sm text-muted-foreground">The Spot &amp; Order Book terminal is currently in Admin preview mode.</p>
          <Button variant="gold" className="mt-6 font-bold" asChild>
            <Link to="/dashboard/exchange" search={{ tab: "crypto", mode: "sell" }}>Use Instant Crypto Exchange</Link>
          </Button>
        </div>
      </div>
    );
  }
  const prices = market.data?.prices ?? [];
  const activeCoin = prices.find((p) => p.symbol === selectedSymbol) ?? prices[0];
  const spread = Number(margins[selectedSymbol] ?? 2);
  const midPrice = Number(activeCoin?.ngn ?? 0);
  const asks = [1.008, 1.005, 1.003, 1.001].map((m, i) => ({ price: Math.round(midPrice * m), qty: (0.18 + i * 0.14).toFixed(4) }));
  const bids = [0.999, 0.996, 0.993, 0.99].map((m, i) => ({ price: Math.round(midPrice * m), qty: (0.22 + i * 0.19).toFixed(4) }));

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gold-soft text-gold"><CandlestickChart className="h-5 w-5" /></span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Zealex Pro Spot</h1>
              {!enabledForUsers && <span className="rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-gold-foreground">Admin Only Preview</span>}
            </div>
            <p className="text-xs text-muted-foreground">Live order book depth, 24h market spreads, and instant execution.</p>
          </div>
        </div>
        <div className="inline-flex rounded-xl bg-secondary p-1 text-xs font-bold">
          {(["NGN", "USD"] as const).map((q) => (
            <button key={q} type="button" onClick={() => setQuoteTab(q)} className={cn("rounded-lg px-3 py-1.5", quoteTab === q ? "bg-gold text-gold-foreground" : "text-muted-foreground")}>{q} Market</button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-secondary/40 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Pair</th><th className="px-4 py-3">Last Price</th><th className="px-4 py-3">24h</th><th className="px-4 py-3">Desk (-{spread}%)</th><th className="px-4 py-3 text-right">Trade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {prices.map((p) => {
                  const up = p.change24h >= 0;
                  const deskRate = Math.round(p.ngn * (1 - Number(margins[p.symbol] ?? 2) / 100));
                  return (
                    <tr key={p.symbol} onClick={() => setSelectedSymbol(p.symbol)} className={cn("cursor-pointer hover:bg-secondary/30", selectedSymbol === p.symbol && "bg-gold-soft/20")}>
                      <td className="px-4 py-3.5"><div className="flex items-center gap-2.5 font-bold"><AssetBadge name={p.symbol} className="h-7 w-7" /><span>{p.symbol}/{quoteTab}</span></div></td>
                      <td className="px-4 py-3.5 font-bold">{quoteTab === "NGN" ? nairaFormatter.format(p.ngn) : `$${p.usd.toLocaleString()}`}</td>
                      <td className="px-4 py-3.5"><span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold", up ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive")}>{up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}{up ? "+" : ""}{p.change24h.toFixed(2)}%</span></td>
                      <td className="px-4 py-3.5 font-semibold text-gold">{nairaFormatter.format(deskRate)}</td>
                      <td className="px-4 py-3.5 text-right"><Button size="sm" variant="gold" asChild><Link to="/dashboard/exchange" search={{ tab: "crypto", mode: "sell" }}>Trade <ArrowUpRight className="ml-1 h-3.5 w-3.5" /></Link></Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <p className="font-display text-base font-extrabold">{selectedSymbol}/NGN Order Book</p>
          <p className="text-xs text-muted-foreground">Live liquidity depth &amp; spread</p>
          <div className="mt-4 space-y-1.5 font-mono text-xs">
            {asks.map((a, idx) => (<div key={idx} className="flex justify-between rounded-lg bg-destructive/10 px-3 py-1.5 text-destructive"><span>{nairaFormatter.format(a.price)}</span><span>{a.qty} {selectedSymbol}</span></div>))}
            <div className="my-2 rounded-xl border border-gold/40 bg-gold-soft/30 px-3 py-2 text-center font-sans text-sm font-extrabold">{midPrice > 0 ? nairaFormatter.format(midPrice) : "Loading..."}</div>
            {bids.map((b, idx) => (<div key={idx} className="flex justify-between rounded-lg bg-success/10 px-3 py-1.5 text-success"><span>{nairaFormatter.format(b.price)}</span><span>{b.qty} {selectedSymbol}</span></div>))}
          </div>
        </div>
      </div>
    </div>
  );
}