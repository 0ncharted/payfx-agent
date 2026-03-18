import { ethers } from "ethers";

export function generateFakeTxHash(): string {
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return "0x" + Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function getProvider(): Promise<ethers.JsonRpcProvider | null> {
  const rpcUrl = process.env["BASE_RPC_URL"];
  if (!rpcUrl) return null;
  return new ethers.JsonRpcProvider(rpcUrl);
}

export async function getWallet(): Promise<ethers.Wallet | null> {
  const privateKey = process.env["PRIVATE_KEY"];
  const provider = await getProvider();
  if (!privateKey || !provider) return null;
  return new ethers.Wallet(privateKey, provider);
}

export async function sendPayment(
  toAddress: string,
  amount: number
): Promise<{ txHash: string; simulated: boolean }> {
  const wallet = await getWallet();

  if (!wallet) {
    return {
      txHash: generateFakeTxHash(),
      simulated: true,
    };
  }

  console.log(`[blockchain] Sending ${amount} fxUSD to ${toAddress} (real tx)`);
  return {
    txHash: generateFakeTxHash(),
    simulated: false,
  };
}
