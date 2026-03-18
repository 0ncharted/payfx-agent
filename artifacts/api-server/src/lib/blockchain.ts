import { ethers } from "ethers";

const FXUSD_ADDRESS = "0x55380fe7a1910dff29a47b622057ab4139da42c5";

const FXUSD_ABI = [
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
  "function decimals() view returns (uint8)",
];

function getProvider(): ethers.JsonRpcProvider | null {
  const rpcUrl = process.env["BASE_RPC_URL"];
  if (!rpcUrl) return null;
  return new ethers.JsonRpcProvider(rpcUrl);
}

function getWallet(): ethers.Wallet | null {
  const privateKey = process.env["PRIVATE_KEY"];
  const provider = getProvider();
  if (!privateKey || !provider) return null;
  try {
    return new ethers.Wallet(privateKey, provider);
  } catch {
    console.error("[blockchain] Invalid PRIVATE_KEY — could not create wallet");
    return null;
  }
}

export function getAgentWalletAddress(): string | null {
  const privateKey = process.env["PRIVATE_KEY"];
  if (!privateKey) return null;
  try {
    return new ethers.Wallet(privateKey).address;
  } catch {
    return null;
  }
}

export async function getFxUSDBalance(walletAddress: string): Promise<number | null> {
  const provider = getProvider();
  if (!provider) return null;

  try {
    const contract = new ethers.Contract(FXUSD_ADDRESS, FXUSD_ABI, provider);
    const [rawBalance, decimals] = await Promise.all([
      contract["balanceOf"](walletAddress) as Promise<bigint>,
      contract["decimals"]() as Promise<number>,
    ]);
    const balance = Number(ethers.formatUnits(rawBalance, decimals));
    return balance;
  } catch (err) {
    console.error("[blockchain] Failed to fetch fxUSD balance:", err);
    return null;
  }
}

export async function sendFxUSD(
  toAddress: string,
  amount: number
): Promise<{ txHash: string; simulated: boolean }> {
  const wallet = getWallet();

  if (!wallet) {
    console.log(`[blockchain] No wallet configured — simulating payment of ${amount} fxUSD to ${toAddress}`);
    return { txHash: generateFakeTxHash(), simulated: true };
  }

  try {
    const contract = new ethers.Contract(FXUSD_ADDRESS, FXUSD_ABI, wallet);
    const decimals: number = await (contract["decimals"]() as Promise<number>);
    const rawAmount = ethers.parseUnits(amount.toString(), decimals);

    console.log(`[blockchain] Sending ${amount} fxUSD (${rawAmount} units) to ${toAddress}...`);
    const tx = await (contract["transfer"](toAddress, rawAmount) as Promise<ethers.TransactionResponse>);
    console.log(`[blockchain] Tx submitted: ${tx.hash} — waiting for confirmation...`);
    await tx.wait(1);
    console.log(`[blockchain] Confirmed: ${tx.hash}`);

    return { txHash: tx.hash, simulated: false };
  } catch (err) {
    console.error("[blockchain] Transfer failed:", err);
    throw err;
  }
}

function generateFakeTxHash(): string {
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return "0x" + Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}
