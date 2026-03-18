import React, { useState } from "react";
import { motion } from "framer-motion";
import { TreasuryCard } from "@/components/TreasuryCard";
import { AddWorkerForm } from "@/components/AddWorkerForm";
import { WorkersTable } from "@/components/WorkersTable";
import { TransactionHistory } from "@/components/TransactionHistory";
import { Button } from "@/components/ui-custom";
import { useRunPayroll } from "@/hooks/use-payfx";
import { useToast } from "@/hooks/use-toast";
import { Play, CheckCircle2, AlertTriangle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface FailedPayment {
  workerId: string;
  reason: string;
}

export default function Dashboard() {
  const { toast } = useToast();
  const runPayrollMutation = useRunPayroll();
  const [failedPayments, setFailedPayments] = useState<FailedPayment[]>([]);

  const handleRunPayroll = async () => {
    setFailedPayments([]);
    try {
      const result = await runPayrollMutation.mutateAsync();

      const failed: FailedPayment[] = (result.transactions as Array<{ workerId: string; status: string; failureReason?: string }>)
        .filter(t => t.status === "failed")
        .map(t => ({ workerId: t.workerId, reason: t.failureReason ?? "Insufficient fxUSD balance" }));

      setFailedPayments(failed);

      if (result.processed > 0 && failed.length === 0) {
        toast({
          title: "Payroll Executed Successfully",
          description: (
            <div className="mt-2 flex flex-col gap-1">
              <span className="flex items-center text-sm">
                <CheckCircle2 className="w-4 h-4 text-primary mr-2" /> Paid {result.processed} worker{result.processed !== 1 ? "s" : ""}
              </span>
              <span className="flex items-center text-sm text-muted-foreground">
                Total: {formatCurrency(result.totalPaid)} fxUSD
              </span>
            </div>
          ),
        });
      } else if (failed.length > 0) {
        toast({
          title: result.processed > 0 ? "Payroll Partially Failed" : "Payroll Failed",
          description: result.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Payroll Check",
          description: result.message || "No workers are due for payment today.",
        });
      }
    } catch (error) {
      toast({
        title: "Payroll Failed",
        description: "An error occurred while executing payroll.",
        variant: "destructive",
      });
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

          <div className="flex items-center space-x-4">
            <div className="hidden md:flex items-center px-3 py-1.5 bg-secondary rounded-full border border-border/50 text-xs font-medium text-muted-foreground">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse mr-2" />
              Agent Active
            </div>

            <Button
              onClick={handleRunPayroll}
              isLoading={runPayrollMutation.isPending}
              className="gap-2"
            >
              <Play className="w-4 h-4" />
              <span className="hidden sm:inline">Run Payroll Now</span>
              <span className="sm:hidden">Run</span>
            </Button>
          </div>
        </div>
      </nav>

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
            Automate remote worker payments with fxUSD on the Base network.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="col-span-1"
          >
            <TreasuryCard />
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
