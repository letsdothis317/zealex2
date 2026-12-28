export async function createBlockradarDepositAddress(opts: {
  asset: string;
  network?: string;
  userId: string;
}): Promise<{ address: string; id: string }> {
  const apiKey = (process.env.BLOCKRADAR_API_KEY ?? "").trim();
  if (!apiKey) throw new Error("BLOCKRADAR_API_KEY is not configured in Vercel.");

  const sym = opts.asset.toUpperCase();
  const net = (opts.network ?? "").toUpperCase();

  const walletId =
    (net.includes("TRC") || sym === "TRX" ? process.env.BLOCKRADAR_TRON_WALLET_ID : undefined) ||
    (net.includes("BEP") || sym === "BNB" ? process.env.BLOCKRADAR_BSC_WALLET_ID : undefined) ||
    (net.includes("SOL") || sym === "SOL" ? process.env.BLOCKRADAR_SOL_WALLET_ID : undefined) ||
    (sym === "BTC" ? process.env.BLOCKRADAR_BTC_WALLET_ID : undefined) ||
    (net.includes("ERC") || sym === "ETH" ? process.env.BLOCKRADAR_ETH_WALLET_ID : undefined) ||
    process.env.BLOCKRADAR_MASTER_WALLET_ID ||
    "";

  if (!walletId.trim()) {
    throw new Error("Set BLOCKRADAR_MASTER_WALLET_ID in Vercel environment variables.");
  }

  const baseUrl = ["https://api", "blockradar", "co"].join(".") + "/v1";
  const res = await fetch(`${baseUrl}/wallets/${encodeURIComponent(walletId.trim())}/addresses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      label: `zealex-${opts.userId.slice(0, 8)}-${sym}`,
      metadata: { user_id: opts.userId, asset: sym, network: opts.network ?? "" },
      disableAutoSweep: false,
      enableGaslessWithdraw: true,
    }),
  });

  const json = (await res.json().catch(() => null)) as {
    data?: { id?: string; address?: string };
    message?: string;
  } | null;

  const address = String(json?.data?.address ?? "").trim();
  const id = String(json?.data?.id ?? `rad_${Date.now()}`).trim();
  if (!res.ok || !address) {
    throw new Error(json?.message || "Blockradar could not generate address");
  }
  return { address, id };
}