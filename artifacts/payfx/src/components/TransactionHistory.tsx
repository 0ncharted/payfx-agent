import { useGetTransactions } from "@workspace/api-client-react";
import { formatCurrency, truncateAddress } from "@/lib/utils";
import { Card, Badge } from "@/components/ui-custom";
import { format } from "date-fns";
import { Activity, ExternalLink, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";

export function TransactionHistory() {
  const { data: transactions, isLoading } = useGetTransactions();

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
            {transactions?.map((tx, idx) => (
              <motion.div 
                key={tx.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="p-5 flex items-center justify-between hover:bg-secondary/20 transition-colors group"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center border border-border">
                    <ArrowUpRight className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <div className="font-semibold text-foreground flex items-center">
                      {tx.workerName}
                      <Badge variant="success" className="ml-2 !text-[10px] !px-1.5 !py-0 uppercase tracking-wider">
                        {tx.status}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {format(new Date(tx.timestamp), "MMM d, yyyy • h:mm a")}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-bold text-foreground">
                    {formatCurrency(tx.amount)} <span className="text-xs text-muted-foreground font-normal">fxUSD</span>
                  </div>
                  <a 
                    href={`https://basescan.org/tx/${tx.txHash}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center mt-1 text-xs font-mono text-primary hover:text-primary/80 transition-colors"
                  >
                    {truncateAddress(tx.txHash)}
                    <ExternalLink className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
