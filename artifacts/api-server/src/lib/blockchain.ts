import { ethers } from "ethers";

const FXUSD_ADDRESS = "0x55380fe7a1910dff29a47b622057ab4139da42c5";

const FXUSD_ABI = [
  "function balanceOf(address account) view returns (uint256)",
  "function decimals() view returns (uint8)",
];

function getProvider(): ethers.JsonRpcProvider | null {
  const rpcUrl = process.env["BASE_RPC_URL"];
  if (!rpcUrl) return null;
  return new ethers.JsonRpcProvider(rpcUrl);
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
    return Number(ethers.formatUnits(rawBalance, decimals));
  } catch (err) {
    console.error("[blockchain] Failed to fetch fxUSD balance:", err);
    return null;
  }
}
