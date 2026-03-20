import { useState, useCallback, useEffect } from "react";
import { ethers } from "ethers";

const FXUSD_ADDRESS = "0x55380fe7a1910dff29a47b622057ab4139da42c5";
const FXSAVE_ADDRESS = "0x85DfBE8C834aE0451613E58604E6E165Abb5c4Db";
const BASE_CHAIN_ID = 8453;

const FXUSD_ABI = [
  "function balanceOf(address account) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function approve(address spender, uint256 amount) returns (bool)",
];

const FXSAVE_ABI = [
  "function deposit(uint256 assets, address receiver) returns (uint256)",
];

export interface PayrollTxEntry {
  workerId: string;
  workerName: string;
  amount: number;
  txHash: string;
  status: "confirmed" | "failed";
  type: "salary" | "savings";
  failureReason?: string;
}

export interface WorkerForPayroll {
  id: string;
  name: string;
  walletAddress: string;
  salaryAmount: number;
  savingsRate?: number;
}

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on: (event: string, handler: (...args: unknown[]) => void) => void;
      removeListener: (event: string, handler: (...args: unknown[]) => void) => void;
    };
  }
}

export function useWallet() {
  const [address, setAddress] = useState<string | null>(null);
  const [fxUSDBalance, setFxUSDBalance] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isCorrectNetwork, setIsCorrectNetwork] = useState<boolean | null>(null);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);

  const fetchFxUSDBalance = useCallback(async (prov: ethers.BrowserProvider, addr: string) => {
    try {
      const contract = new ethers.Contract(FXUSD_ADDRESS, FXUSD_ABI, prov);
      const [rawBalance, decimals] = await Promise.all([
        contract["balanceOf"](addr) as Promise<bigint>,
        contract["decimals"]() as Promise<number>,
      ]);
      return Number(ethers.formatUnits(rawBalance, decimals));
    } catch {
      return null;
    }
  }, []);

  const checkAndSetNetwork = useCallback(async (prov: ethers.BrowserProvider) => {
    const network = await prov.getNetwork();
    const correct = Number(network.chainId) === BASE_CHAIN_ID;
    setIsCorrectNetwork(correct);
    return correct;
  }, []);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      alert("MetaMask is not installed. Please install it from metamask.io");
      return;
    }
    setIsConnecting(true);
    try {
      const prov = new ethers.BrowserProvider(window.ethereum);
      await prov.send("eth_requestAccounts", []);
      const signer = await prov.getSigner();
      const addr = await signer.getAddress();
      const correct = await checkAndSetNetwork(prov);
      setProvider(prov);
      setAddress(addr);
      if (correct) {
        const bal = await fetchFxUSDBalance(prov, addr);
        setFxUSDBalance(bal);
      }
    } catch (err) {
      console.error("[wallet] Failed to connect:", err);
    } finally {
      setIsConnecting(false);
    }
  }, [checkAndSetNetwork, fetchFxUSDBalance]);

  const switchToBase = useCallback(async () => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0x2105" }],
      });
      if (provider && address) {
        const correct = await checkAndSetNetwork(provider);
        if (correct) {
          const bal = await fetchFxUSDBalance(provider, address);
          setFxUSDBalance(bal);
        }
      }
    } catch (err: unknown) {
      const switchError = err as { code?: number };
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: "0x2105",
              chainName: "Base",
              nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
              rpcUrls: ["https://mainnet.base.org"],
              blockExplorerUrls: ["https://basescan.org"],
            },
          ],
        });
      }
    }
  }, [provider, address, checkAndSetNetwork, fetchFxUSDBalance]);

  const refreshBalance = useCallback(async () => {
    if (provider && address && isCorrectNetwork) {
      const bal = await fetchFxUSDBalance(provider, address);
      setFxUSDBalance(bal);
    }
  }, [provider, address, isCorrectNetwork, fetchFxUSDBalance]);

  const sendPayroll = useCallback(
    async (workers: WorkerForPayroll[]): Promise<PayrollTxEntry[]> => {
      if (!provider || !address) throw new Error("Wallet not connected");

      const signer = await provider.getSigner();
      const fxUSD = new ethers.Contract(FXUSD_ADDRESS, FXUSD_ABI, signer);
      const fxSAVE = new ethers.Contract(FXSAVE_ADDRESS, FXSAVE_ABI, signer);
      const decimals: number = await (fxUSD["decimals"]() as Promise<number>);

      const results: PayrollTxEntry[] = [];

      for (const worker of workers) {
        const rate = worker.savingsRate ?? 0;
        const savingsAmount = parseFloat((worker.salaryAmount * (rate / 100)).toFixed(6));
        const netSalary = parseFloat((worker.salaryAmount - savingsAmount).toFixed(6));

        try {
          const salaryRaw = ethers.parseUnits(netSalary.toString(), decimals);
          const tx = await (fxUSD["transfer"](worker.walletAddress, salaryRaw) as Promise<ethers.TransactionResponse>);
          await tx.wait(1);
          results.push({
            workerId: worker.id,
            workerName: worker.name,
            amount: netSalary,
            txHash: tx.hash,
            status: "confirmed",
            type: "salary",
          });
        } catch (err: unknown) {
          const txErr = err as { message?: string };
          results.push({
            workerId: worker.id,
            workerName: worker.name,
            amount: worker.salaryAmount,
            txHash: "0x0000000000000000000000000000000000000000000000000000000000000000",
            status: "failed",
            type: "salary",
            failureReason: txErr.message ?? "Transfer failed",
          });
          continue;
        }

        if (savingsAmount > 0) {
          try {
            const savingsRaw = ethers.parseUnits(savingsAmount.toString(), decimals);
            const approveTx = await (fxUSD["approve"](FXSAVE_ADDRESS, savingsRaw) as Promise<ethers.TransactionResponse>);
            await approveTx.wait(1);
            const depositTx = await (fxSAVE["deposit"](savingsRaw, worker.walletAddress) as Promise<ethers.TransactionResponse>);
            await depositTx.wait(1);
            results.push({
              workerId: worker.id,
              workerName: worker.name,
              amount: savingsAmount,
              txHash: depositTx.hash,
              status: "confirmed",
              type: "savings",
            });
          } catch (err: unknown) {
            const savErr = err as { message?: string };
            results.push({
              workerId: worker.id,
              workerName: worker.name,
              amount: savingsAmount,
              txHash: "0x0000000000000000000000000000000000000000000000000000000000000000",
              status: "failed",
              type: "savings",
              failureReason: savErr.message ?? "Savings deposit failed",
            });
          }
        }
      }

      await refreshBalance();
      return results;
    },
    [provider, address, refreshBalance]
  );

  useEffect(() => {
    if (!window.ethereum) return;
    const handleAccountsChanged = (accounts: unknown) => {
      const accs = accounts as string[];
      if (accs.length === 0) {
        setAddress(null);
        setFxUSDBalance(null);
        setProvider(null);
        setIsCorrectNetwork(null);
      } else {
        setAddress(accs[0]!);
      }
    };
    const handleChainChanged = () => {
      window.location.reload();
    };
    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);
    return () => {
      window.ethereum?.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum?.removeListener("chainChanged", handleChainChanged);
    };
  }, []);

  return {
    address,
    fxUSDBalance,
    isConnecting,
    isCorrectNetwork,
    provider,
    connect,
    switchToBase,
    sendPayroll,
    refreshBalance,
  };
}
