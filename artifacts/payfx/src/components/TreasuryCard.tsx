import { useGetTreasury } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/utils";
import { Card } from "@/components/ui-custom";
import { Wallet, TrendingUp, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export function TreasuryCard() {
  const { data, isLoading, isError } = useGetTreasury();

  return (
    <Card className="relative overflow-hidden h-full flex flex-col justify-between group">
      {/* Decorative background glow */}
      <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary/20 blur-[80px] rounded-full pointer-events-none group-hover:bg-primary/30 transition-colors duration-700" />
      
      <div className="p-6 relative z-10">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center space-x-2">
            <div className="p-2.5 bg-secondary/80 backdrop-blur-sm rounded-xl border border-white/5">
              <Wallet className="w-5 h-5 text-primary" />
            </div>
            <span className="font-semibold text-muted-foreground">Treasury Balance</span>
          </div>
          <div className="flex items-center space-x-1 px-2.5 py-1 bg-primary/10 border border-primary/20 rounded-full text-xs font-medium text-primary">
            <Sparkles className="w-3 h-3" />
            <span>Base Network</span>
          </div>
        </div>

        <div>
          {isLoading ? (
            <div className="h-12 w-48 bg-secondary/50 rounded-lg animate-pulse" />
          ) : isError ? (
            <div className="text-destructive">Failed to load balance</div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-baseline space-x-2"
            >
              <h2 className="text-5xl font-display font-extrabold tracking-tight bg-gradient-to-br from-white to-white/60 bg-clip-text text-transparent">
                {formatCurrency(data?.balance || 0)}
              </h2>
              <span className="text-xl font-bold text-primary">{data?.currency || 'fxUSD'}</span>
            </motion.div>
          )}
        </div>
      </div>

      <div className="bg-secondary/30 border-t border-border/50 p-4 relative z-10 backdrop-blur-md">
        <div className="flex items-center text-sm text-muted-foreground">
          <TrendingUp className="w-4 h-4 mr-2 text-primary" />
          Ready for scheduled dispersals
        </div>
      </div>
    </Card>
  );
}
