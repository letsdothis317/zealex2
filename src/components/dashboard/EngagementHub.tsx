import { useEffect, useState } from "react";
import { Bell, Flame, CheckCircle2, Trash2, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { nairaFormatter } from "@/lib/market-data";

const NIGERIAN_PAYOUTS = [
  { name: "Chinedu O.", city: "Lagos", amount: 145000, asset: "Apple US ($100)", mins: "2 mins ago" },
  { name: "Amina B.", city: "Abuja", amount: 312500, asset: "USDT (TRC20)", mins: "5 mins ago" },
  { name: "Emeka K.", city: "Port Harcourt", amount: 88500, asset: "Steam UK (£50)", mins: "9 mins ago" },
  { name: "Zainab M.", city: "Kano", amount: 540000, asset: "Bitcoin (BTC)", mins: "14 mins ago" },
  { name: "Tunde A.", city: "Ibadan", amount: 64000, asset: "Amazon US ($50)", mins: "18 mins ago" },
  { name: "Ngozi E.", city: "Uyo", amount: 215000, asset: "Razer Gold ($150)", mins: "24 mins ago" },
  { name: "Ibrahim S.", city: "Kaduna", amount: 420000, asset: "Ethereum (ETH)", mins: "31 mins ago" },
  { name: "Funke D.", city: "Lekki", amount: 118000, asset: "Sephora US ($100)", mins: "37 mins ago" },
  { name: "Uche N.", city: "Enugu", amount: 195000, asset: "USDT (BEP20)", mins: "44 mins ago" },
  { name: "Babatunde O.", city: "Abeokuta", amount: 76500, asset: "Google Play ($60)", mins: "52 mins ago" },
  { name: "Halima Y.", city: "Jos", amount: 280000, asset: "Solana (SOL)", mins: "1 hr ago" },
  { name: "Oluwaseun P.", city: "Benin City", amount: 158000, asset: "Apple US ($120)", mins: "1 hr ago" },
  { name: "Kelechi I.", city: "Owerri", amount: 94000, asset: "Steam US ($75)", mins: "2 hrs ago" },
  { name: "Mariam A.", city: "Ilorin", amount: 365000, asset: "USDT (TRC20)", mins: "2 hrs ago" },
];
type AlertItem = { id: string; asset: string; target: number };

export function EngagementHub() {
  const todayKey = new Date().toISOString().slice(0, 10);
  const [streak, setStreak] = useState(1);
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [points, setPoints] = useState(10);

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [alertAsset, setAlertAsset] = useState("USDT");
  const [alertTarget, setAlertTarget] = useState("");
  const [payoutOffset, setPayoutOffset] = useState(0);

  useEffect(() => {
    try {
      const savedDay = localStorage.getItem("zx_checkin_day");
      const savedStreak = Number(localStorage.getItem("zx_checkin_streak") || 1);
      const savedPts = Number(localStorage.getItem("zx_points") || 10);
      setStreak(savedStreak);
      setPoints(savedPts);
      setCheckedInToday(savedDay === todayKey);

      const rawAlerts = JSON.parse(localStorage.getItem("zx_price_alerts") || "[]");
      if (Array.isArray(rawAlerts)) setAlerts(rawAlerts);
    } catch {}

    const timer = window.setInterval(() => {
      setPayoutOffset((prev) => (prev + 1) % NIGERIAN_PAYOUTS.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [todayKey]);

  function handleCheckIn() {
    if (checkedInToday) return;
    const nextStreak = streak + 1;
    const nextPoints = points + 25;
    setStreak(nextStreak);
    setPoints(nextPoints);
    setCheckedInToday(true);
    localStorage.setItem("zx_checkin_day", todayKey);
    localStorage.setItem("zx_checkin_streak", String(nextStreak));
    localStorage.setItem("zx_points", String(nextPoints));
    toast.success("+25 Zealex Trader Points earned!");
  }

  function addAlert(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(alertTarget);
    if (!(num > 0)) return toast.error("Enter a valid target rate");
    const next = [{ id: String(Date.now()), asset: alertAsset, target: num }, ...alerts].slice(0, 5);
    setAlerts(next);
    setAlertTarget("");
    localStorage.setItem("zx_price_alerts", JSON.stringify(next));
    toast.success(`Price alert set for ${alertAsset} at ${nairaFormatter.format(num)}`);
  }

  function removeAlert(id: string) {
    const next = alerts.filter((a) => a.id !== id);
    setAlerts(next);
    localStorage.setItem("zx_price_alerts", JSON.stringify(next));
  }

  const visiblePayouts = Array.from({ length: 5 }, (_, i) => NIGERIAN_PAYOUTS[(payoutOffset + i) % NIGERIAN_PAYOUTS.length]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold-soft text-gold"><Flame className="h-5 w-5" /></span>
              <div>
                <p className="text-sm font-bold">Daily Trader Streak</p>
                <p className="text-xs text-muted-foreground">{streak} day streak · <span className="font-bold text-gold">{points} pts</span></p>
              </div>
            </div>
            <Button type="button" size="sm" variant={checkedInToday ? "outline" : "gold"} disabled={checkedInToday} onClick={handleCheckIn}>
              {checkedInToday ? <><CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-success" /> Claimed Today</> : "Check In (+25 pts)"}
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Check in daily to build your streak and unlock zero-fee withdrawal &amp; rate boost vouchers.</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold-soft text-gold"><Bell className="h-4 w-4" /></span>
            <div>
              <p className="text-sm font-bold">Price Alert Watchlist</p>
              <p className="text-xs text-muted-foreground">Track your target Naira rate</p>
            </div>
          </div>
          <form onSubmit={addAlert} className="mt-3 flex gap-2">
            <select value={alertAsset} onChange={(e) => setAlertAsset(e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-bold">
              {["USDT", "BTC", "ETH", "SOL", "BNB", "Apple US", "Amazon US", "Steam US"].map((a) => (<option key={a} value={a}>{a}</option>))}
            </select>
            <Input type="number" placeholder="Target ₦ rate" value={alertTarget} onChange={(e) => setAlertTarget(e.target.value)} className="h-9 text-xs" />
            <Button type="submit" size="sm" variant="gold">Set</Button>
          </form>
          {alerts.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {alerts.map((a) => (
                <span key={a.id} className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft/40 px-2.5 py-0.5 text-[11px] font-semibold">
                  {a.asset} @ {nairaFormatter.format(a.target)}
                  <button type="button" onClick={() => removeAlert(a.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-3 w-3" /></button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-success" />
            <p className="text-sm font-bold">Live Recent Payouts</p>
          </div>
          <span className="text-[11px] font-semibold text-muted-foreground">Instant NGN bank settlements</span>
        </div>
        <div className="mt-3 divide-y divide-border">
          {visiblePayouts.map((p, idx) => (
            <div key={`${p.name}-${idx}`} className="flex items-center justify-between py-2.5 text-xs">
              <div>
                <p className="font-bold text-foreground">{p.name} <span className="font-normal text-muted-foreground">({p.city})</span></p>
                <p className="text-[11px] text-muted-foreground">Cashed out {p.asset}</p>
              </div>
              <div className="text-right">
                <p className="inline-flex items-center gap-0.5 font-bold text-success"><ArrowUpRight className="h-3.5 w-3.5" />{nairaFormatter.format(p.amount)}</p>
                <p className="text-[10px] text-muted-foreground">{p.mins}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}