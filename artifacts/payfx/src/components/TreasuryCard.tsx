import { useGetTreasury, useSyncTreasury } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/utils";
import { Card } from "@/components/ui-custom";
import { Wallet, TrendingUp, Sparkles, RefreshCw, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";

function truncateAddress(addr: string): string {
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

export function TreasuryCard() {
  const { data, isLoading, isError, refetch } = useGetTreasury();
  const { mutate: sync, isPending: isSyncing } = useSyncTreasury({
    mutation: {
      onSuccess: () => refetch(),
    },
  });

  return (
    <Card className="relative overflow-hidden h-full flex flex-col justify-between group">
      <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary/20 blur-[80px] rounded-full pointer-events-none group-hover:bg-primary/30 transition-colors duration-700" />

      <div className="p-6 relative z-10">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center space-x-2">
            <div className="p-2.5 bg-secondary/80 backdrop-blur-sm rounded-xl border border-white/5">
              <Wallet className="w-5 h-5 text-primary" />
            </div>
            <span className="font-semibold text-muted-foreground">Treasury Balance</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => sync({})}
              disabled={isSyncing}
              title="Sync from blockchain"
              className="p-1.5 rounded-lg hover:bg-secondary/60 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 text-muted-foreground ${isSyncing ? "animate-spin" : ""}`} />
            </button>
            <div className="flex items-center space-x-1 px-2.5 py-1 bg-primary/10 border border-primary/20 rounded-full text-xs font-medium text-primary">
              <Sparkles className="w-3 h-3" />
              <span>Base Network</span>
            </div>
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
              <span className="text-xl font-bold text-primary">{data?.currency || "fxUSD"}</span>
            </motion.div>
          )}
        </div>

        {data?.walletAddress && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-4 flex items-center gap-2"
          >
            <span className="text-xs text-muted-foreground">Agent wallet:</span>
            <a
              href={`https://basescan.org/address/${data.walletAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs font-mono text-primary hover:text-primary/80 transition-colors"
              title={data.walletAddress}
            >
              {truncateAddress(data.walletAddress)}
              <ExternalLink className="w-3 h-3" />
            </a>
          </motion.div>
        )}
      </div>

      <div className="bg-secondary/30 border-t border-border/50 p-4 relative z-10 backdrop-blur-md">
        <div className="flex items-center text-sm text-muted-foreground">
          <TrendingUp className="w-4 h-4 mr-2 text-primary" />
          {data?.onchain ? "Live onchain balance · fxUSD on Base" : "Ready for scheduled dispersals"}
        </div>
      </div>
    </Card>
  );
}
