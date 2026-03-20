import React, { useState } from "react";
import { motion } from "framer-motion";
import { TreasuryCard } from "@/components/TreasuryCard";
import { AddWorkerForm } from "@/components/AddWorkerForm";
import { WorkersTable } from "@/components/WorkersTable";
import { TransactionHistory } from "@/components/TransactionHistory";
import { Button } from "@/components/ui-custom";
import { useRunPayroll, useLogPayroll } from "@/hooks/use-payfx";
import { useWallet } from "@/hooks/use-wallet";
import { useToast } from "@/hooks/use-toast";
import { Play, Wallet, AlertTriangle, CheckCircle2, ArrowRightLeft } from "lucide-react";
import { formatCurrency, truncateAddress } from "@/lib/utils";

interface FailedPayment {
  workerId: string;
  reason: string;
}

export default function Dashboard() {
  const { toast } = useToast();
  const runPayrollMutation = useRunPayroll();
  const logPayrollMutation = useLogPayroll();
  const [failedPayments, setFailedPayments] = useState<FailedPayment[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const {
    address,
    fxUSDBalance,
    isConnecting,
    isCorrectNetwork,
    connect,
    switchToBase,
    sendPayroll,
    refreshBalance,
  } = useWallet();

  const handleRunPayroll = async () => {
    if (!address) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your MetaMask wallet before running payroll.",
        variant: "destructive",
      });
      return;
    }

    if (isCorrectNetwork === false) {
      toast({
        title: "Wrong Network",
        description: "Please switch to Base network in MetaMask.",
        variant: "destructive",
      });
      return;
    }

    setFailedPayments([]);
    setIsRunning(true);

    try {
      const { dueWorkers, message } = await runPayrollMutation.mutateAsync();

      if (!dueWorkers || dueWorkers.length === 0) {
        toast({ title: "Payroll Check", description: message || "No workers due for payment today." });
        setIsRunning(false);
        return;
      }

      toast({
        title: "Sending Payments",
        description: `Sending ${dueWorkers.length} payment(s) via MetaMask — please confirm each transaction.`,
      });

      const txResults = await sendPayroll(
        dueWorkers.map(w => ({
          id: w.id,
          name: w.name,
          walletAddress: w.walletAddress,
          salaryAmount: w.salaryAmount,
          savingsRate: (w as { savingsRate?: number }).savingsRate ?? 0,
        }))
      );

      await logPayrollMutation.mutateAsync({ data: { transactions: txResults } });

      const failed = txResults
        .filter(t => t.status === "failed" && t.type === "salary")
        .map(t => ({ workerId: t.workerId, reason: t.failureReason ?? "Transfer failed" }));

      setFailedPayments(failed);

      const salaryTxs = txResults.filter(t => t.type === "salary");
      const confirmed = salaryTxs.filter(t => t.status === "confirmed");
      const totalPaid = confirmed.reduce((sum, t) => sum + t.amount, 0);

      if (confirmed.length > 0 && failed.length === 0) {
        toast({
          title: "Payroll Executed",
          description: (
            <div className="mt-2 flex flex-col gap-1">
              <span className="flex items-center text-sm">
                <CheckCircle2 className="w-4 h-4 text-primary mr-2" />
                Paid {confirmed.length} worker{confirmed.length !== 1 ? "s" : ""}
              </span>
              <span className="text-sm text-muted-foreground">
                Total: {formatCurrency(totalPaid)} fxUSD
              </span>
            </div>
          ),
        });
      } else if (failed.length > 0) {
        toast({
          title: confirmed.length > 0 ? "Payroll Partially Failed" : "Payroll Failed",
          description: `${failed.length} payment(s) failed. Check transaction history for details.`,
          variant: "destructive",
        });
      }
    } catch (err: unknown) {
      const e = err as { message?: string };
      const msg = e.message ?? "";
      if (msg.includes("user rejected") || msg.includes("ACTION_REJECTED")) {
        toast({
          title: "Transaction Cancelled",
          description: "You rejected the transaction in MetaMask.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Payroll Failed",
          description: msg || "An error occurred while executing payroll.",
          variant: "destructive",
        });
      }
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="min-h-screen pb-20 selection:bg-primary/30">
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50 supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-emerald-600 flex items-center justify-center shadow-lg shadow-primary/20">
              <svg className="w-5 h-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span className="text-xl font-display font-bold tracking-tight">PayFX</span>
          </div>

          <div className="flex items-center space-x-3">
            {address ? (
              <>
                <div className="hidden md:flex items-center px-3 py-1.5 bg-secondary rounded-full border border-border/50 text-xs font-medium text-muted-foreground gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <span className="font-mono">{truncateAddress(address)}</span>
                </div>
                <Button
                  onClick={handleRunPayroll}
                  isLoading={isRunning}
                  disabled={isRunning || isCorrectNetwork === false}
                  className="gap-2"
                >
                  <Play className="w-4 h-4" />
                  <span className="hidden sm:inline">Run Payroll Now</span>
                  <span className="sm:hidden">Run</span>
                </Button>
              </>
            ) : (
              <Button onClick={connect} isLoading={isConnecting} className="gap-2">
                <Wallet className="w-4 h-4" />
                Connect Wallet
              </Button>
            )}
          </div>
        </div>
      </nav>

      {isCorrectNetwork === false && (
        <div className="bg-amber-500/10 border-b border-amber-500/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-amber-400">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>You are not on Base network. Switch to Base to run payroll.</span>
            </div>
            <Button
              onClick={switchToBase}
              className="text-xs h-8 px-3 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 mr-1.5" />
              Switch to Base
            </Button>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl"
        >
          <h1 className="text-3xl md:text-4xl font-display font-bold tracking-tight">
            AI-Powered Global Payroll
          </h1>
          <p className="mt-2 text-muted-foreground text-lg">
            Connect your wallet and pay remote workers directly in fxUSD on Base.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="col-span-1"
          >
            <TreasuryCard
              walletAddress={address}
              fxUSDBalance={fxUSDBalance}
              isConnected={!!address}
              onRefresh={refreshBalance}
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="col-span-1 lg:col-span-2"
          >
            <AddWorkerForm />
          </motion.div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <WorkersTable failedPayments={failedPayments} />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <TransactionHistory />
          </motion.div>
        </div>
      </main>
    </div>
  );
}
