import { cn } from "@/lib/utils";

export function AssetBadge({ name, className }: { name: string; className?: string }) {
  const k = (name || "").trim().toUpperCase();

  if (k.includes("BTC") || k.includes("BITCOIN")) {
    return (
      <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F7931A] text-white shadow-xs", className)}>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current"><path d="M14.2 11.4c1-.5 1.6-1.4 1.4-2.6-.2-1.6-1.5-2.2-3.3-2.4V4h-1.4v2.3H9.8V4H8.4v2.3H6v1.5h1.1c.6 0 .8.3.8.7v7c0 .4-.2.7-.8.7H6v1.5h2.4V20h1.4v-2.3h1.1V20h1.4v-2.3c2.3-.1 3.9-.8 4.2-2.9.2-1.6-.6-2.7-2.3-3.4zm-4.4-3.6h1.8c1 0 1.8.4 1.8 1.4 0 1-.8 1.4-1.8 1.4H9.8V7.8zm2.1 8.4H9.8v-3h2.1c1.2 0 2.1.4 2.1 1.5s-.9 1.5-2.1 1.5z"/></svg>
      </span>
    );
  }
  if (k.includes("ETH") || k.includes("ETHEREUM")) {
    return (
      <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#627EEA] text-white shadow-xs", className)}>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current"><path d="M12 2L5.5 12.2 12 16l6.5-3.8L12 2zm0 15.5L5.5 13.7 12 22l6.5-8.3-6.5 3.8z"/></svg>
      </span>
    );
  }
  if (k.includes("USDT") || k.includes("TETHER")) {
    return (
      <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#26A17B] text-white shadow-xs", className)}>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current"><path d="M13.5 10.7V8.5H18V5.5H6v3h4.5v2.2c-3.6.2-6.3.9-6.3 1.8s2.7 1.6 6.3 1.8V19h3v-4.7c3.6-.2 6.3-.9 6.3-1.8s-2.7-1.6-6.3-1.8z"/></svg>
      </span>
    );
  }
  if (k.includes("BNB")) {
    return (
      <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F3BA2F] text-black shadow-xs", className)}>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current"><path d="M12 4l2.8 2.8-1.6 1.6L12 7.2l-1.2 1.2-1.6-1.6L12 4zm5.2 5.2L20 12l-2.8 2.8-1.6-1.6 1.2-1.2-1.2-1.2 1.6-1.6zm-10.4 0l1.6 1.6L7.2 12l1.2 1.2-1.6 1.6L4 12l2.8-2.8zM12 10.4L13.6 12 12 13.6 10.4 12 12 10.4zm0 6.4l1.2-1.2 1.6 1.6L12 20l-2.8-2.8 1.6-1.6 1.2 1.2z"/></svg>
      </span>
    );
  }
  if (k.includes("SOL")) {
    return (
      <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#14F195] text-black shadow-xs", className)}>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current"><path d="M5 7h12l2-2H7L5 7zm14 4H7l-2 2h12l2-2zM5 17h12l2-2H7l-2 2z"/></svg>
      </span>
    );
  }
  if (k.includes("APPLE") || k.includes("ITUNES")) {
    return (
      <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white shadow-sm", className)}>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current"><path d="M17.05 12.04c-.03-2.6 2.12-3.85 2.22-3.9-1.21-1.77-3.1-2.01-3.77-2.04-1.6-.16-3.13.94-3.94.94-.81 0-2.07-.92-3.4-.9-1.75.03-3.36 1.02-4.26 2.58-1.82 3.15-.47 7.8 1.3 10.35.86 1.25 1.89 2.65 3.24 2.6 1.3-.05 1.79-.84 3.36-.84 1.57 0 2.01.84 3.39.81 1.4-.02 2.29-1.27 3.15-2.53.99-1.45 1.4-2.85 1.42-2.92-.03-.01-2.72-1.04-2.75-4.13zM14.5 4.6c.72-.87 1.2-2.08 1.07-3.29-1.03.04-2.28.69-3.02 1.56-.66.77-1.24 2-1.09 3.18 1.15.09 2.32-.58 3.04-1.45z"/></svg>
      </span>
    );
  }
  if (k.includes("AMAZON")) {
    return (
      <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF9900] text-black shadow-sm", className)}>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current"><path d="M15.8 14.3c-2.2 1.6-5.4 2.5-8.2 2.5-3.9 0-7.4-1.4-10.1-3.8-.2-.2 0-.5.2-.3 2.9 1.7 6.5 2.7 10.2 2.7 2.5 0 5.3-.5 7.8-1.6.4-.2.7.2.1.5z"/></svg>
      </span>
    );
  }
  if (k.includes("STEAM")) {
    return (
      <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1B2838] text-white shadow-sm", className)}>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current"><path d="M12 2a10 10 0 00-9.9 8.7l5.3 2.2a2.8 2.8 0 011.6-.5l2.4-3.5v-.1a3.8 3.8 0 113.8 3.8h-.1l-3.4 2.5a2.8 2.8 0 01-5.5.6L2.4 14A10 10 0 1012 2z"/></svg>
      </span>
    );
  }
  if (k.includes("GOOGLE")) {
    return (
      <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#01875F] text-white shadow-sm", className)}>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current"><path d="M4 3.5v17l15.5-8.5L4 3.5z"/></svg>
      </span>
    );
  }
  if (k.includes("XBOX")) {
    return (
      <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#107C10] text-white shadow-sm", className)}>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current"><path d="M6.5 4.5C8.1 3.5 10 3 12 3s3.9.5 5.5 1.5C15.6 5.9 13.7 8 12 10.3 10.3 8 8.4 5.9 6.5 4.5zM4.2 6.8c2.2 2.1 4.4 4.8 6 7.5-1.9 2.3-4.1 4.5-6.1 5.7A9.9 9.9 0 014.2 6.8zm15.6 0a9.9 9.9 0 01.1 13.2c-2-1.2-4.2-3.4-6.1-5.7 1.6-2.7 3.8-5.4 6-7.5z"/></svg>
      </span>
    );
  }

  const iconMap: Record<string, { bg: string; label: string }> = {
    SPOTIFY: { bg: "bg-[#1DB954] text-black", label: "SP" },
    PLAYSTATION: { bg: "bg-[#003791] text-white", label: "PS" },
    NETFLIX: { bg: "bg-[#E50914] text-white", label: "N" },
    RAZER: { bg: "bg-[#44D62C] text-black", label: "RZ" },
    SEPHORA: { bg: "bg-neutral-900 text-white", label: "S" },
    VISA: { bg: "bg-[#1A1F71] text-white", label: "V" },
    AMEX: { bg: "bg-[#006FCF] text-white", label: "AX" },
    NIKE: { bg: "bg-neutral-900 text-white", label: "NK" },
    STARBUCKS: { bg: "bg-[#00704A] text-white", label: "SB" },
    WALMART: { bg: "bg-[#0071CE] text-white", label: "W" },
    EBAY: { bg: "bg-[#E53238] text-white", label: "eB" },
  };
  const matchedIcon = Object.entries(iconMap).find(([key]) => k.includes(key))?.[1];
  const palette = ["bg-amber-500 text-black", "bg-emerald-600 text-white", "bg-sky-600 text-white", "bg-rose-600 text-white", "bg-violet-600 text-white"];
  const sum = k.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const parts = k.split(/[\s\-_/]+/).filter(Boolean);
  const badgeText = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : k.slice(0, 2) || "ZX";

  return (
    <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold shadow-sm", matchedIcon ? matchedIcon.bg : palette[sum % palette.length], className)}>
      {matchedIcon ? matchedIcon.label : badgeText}
    </span>
  );
}