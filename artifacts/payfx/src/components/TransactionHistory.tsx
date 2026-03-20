import { useGetTransactions } from "@workspace/api-client-react";
import { formatCurrency, truncateAddress } from "@/lib/utils";
import { Card, Badge } from "@/components/ui-custom";
import { format } from "date-fns";
import { Activity, ExternalLink, ArrowUpRight, XCircle, Trash2, PiggyBank } from "lucide-react";
import { motion } from "framer-motion";
import { useDeleteTransaction } from "@/hooks/use-payfx";

function statusVariant(status: string): "success" | "destructive" | "warning" | "default" {
  if (status === "confirmed") return "success";
  if (status === "failed") return "destructive";
  if (status === "simulated") return "warning";
  return "default";
}

function statusIcon(status: string, type?: string) {
  if (status === "confirmed") {
    if (type === "savings") return <PiggyBank className="w-4 h-4 text-emerald-400" />;
    return <ArrowUpRight className="w-4 h-4 text-primary" />;
  }
  return <XCircle className="w-4 h-4 text-destructive" />;
}

export function TransactionHistory() {
  const { data: transactions, isLoading } = useGetTransactions();
  const deleteTransaction = useDeleteTransaction();

  return (
    <Card className="flex flex-col h-full">
      <div className="p-6 border-b border-border/50 flex items-center space-x-3 sticky top-0 bg-card z-10">
        <div className="p-2 bg-purple-500/10 rounded-xl">
          <Activity className="w-5 h-5 text-purple-400" />
        </div>
        <h2 className="text-xl font-display font-bold">Payout Ledger</h2>
      </div>

      <div className="flex-1 overflow-y-auto min-h-[300px] max-h-[500px]">
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-muted-foreground p-8">
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin mr-3" />
            Loading transactions...
          </div>
        ) : transactions?.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-12">
            <Activity className="w-10 h-10 mb-4 opacity-20" />
            <p>No transactions yet</p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {transactions?.map((tx, idx) => {
              const isFailed = tx.status === "failed";
              const txType = (tx as { type?: string }).type;
              const isSavings = txType === "savings";

              return (
                <motion.div
                  key={tx.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className={`p-5 flex items-center justify-between transition-colors group ${
                    isFailed ? "bg-destructive/5 hover:bg-destructive/8" : "hover:bg-secondary/20"
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center border ${
                        isFailed
                          ? "bg-destructive/10 border-destructive/20"
                          : isSavings
                          ? "bg-emerald-500/10 border-emerald-500/20"
                          : "bg-secondary border-border"
                      }`}
                    >
                      {statusIcon(tx.status, txType)}
                    </div>
                    <div>
                      <div className="font-semibold text-foreground flex items-center gap-2 flex-wrap">
                        <span className={isFailed ? "text-destructive/80" : ""}>{tx.workerName}</span>
                        <Badge
                          variant={statusVariant(tx.status)}
                          className="!text-[10px] !px-1.5 !py-0 uppercase tracking-wider"
                        >
                          {tx.status}
                        </Badge>
                        {txType && (
                          <Badge
                            variant={isSavings ? "success" : "default"}
                            className="!text-[10px] !px-1.5 !py-0 uppercase tracking-wider"
                          >
                            {txType}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {format(new Date(tx.timestamp), "MMM d, yyyy • h:mm a")}
                      </div>
                      {isFailed && (tx as { failureReason?: string }).failureReason && (
                        <div className="text-xs text-destructive mt-0.5">
                          {(tx as { failureReason?: string }).failureReason}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div
                        className={`font-bold ${
                          isFailed
                            ? "text-destructive/60 line-through"
                            : isSavings
                            ? "text-emerald-400"
                            : "text-foreground"
                        }`}
                      >
                        {isSavings ? "+" : ""}{formatCurrency(tx.amount)}{" "}
                        <span className="text-xs text-muted-foreground font-normal">fxUSD</span>
                      </div>
                      {!isFailed && (
                        <a
                          href={`https://basescan.org/tx/${tx.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center mt-1 text-xs font-mono text-primary hover:text-primary/80 transition-colors"
                        >
                          {truncateAddress(tx.txHash)}
                          <ExternalLink className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </a>
                      )}
                    </div>

                    <button
                      onClick={() => deleteTransaction.mutate({ id: tx.id })}
                      disabled={deleteTransaction.isPending}
                      className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all disabled:opacity-30"
                      title="Delete transaction"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
