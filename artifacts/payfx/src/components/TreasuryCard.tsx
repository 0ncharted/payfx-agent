import { formatCurrency, truncateAddress } from "@/lib/utils";
import { Card } from "@/components/ui-custom";
import { Wallet, TrendingUp, Sparkles, ExternalLink, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";

interface TreasuryCardProps {
  walletAddress: string | null;
  fxUSDBalance: number | null;
  isConnected: boolean;
  onRefresh?: () => void;
}

export function TreasuryCard({ walletAddress, fxUSDBalance, isConnected, onRefresh }: TreasuryCardProps) {
  return (
    <Card className="relative overflow-hidden h-full flex flex-col justify-between group">
      <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary/20 blur-[80px] rounded-full pointer-events-none group-hover:bg-primary/30 transition-colors duration-700" />

      <div className="p-6 relative z-10">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center space-x-2">
            <div className="p-2.5 bg-secondary/80 backdrop-blur-sm rounded-xl border border-white/5">
              <Wallet className="w-5 h-5 text-primary" />
            </div>
            <span className="font-semibold text-muted-foreground">Your fxUSD Balance</span>
          </div>
          <div className="flex items-center gap-2">
            {onRefresh && isConnected && (
              <button
                onClick={onRefresh}
                title="Refresh balance"
                className="p-1.5 rounded-lg hover:bg-secondary/60 transition-colors"
              >
                <RefreshCw className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
            <div className="flex items-center space-x-1 px-2.5 py-1 bg-primary/10 border border-primary/20 rounded-full text-xs font-medium text-primary">
              <Sparkles className="w-3 h-3" />
              <span>Base Network</span>
            </div>
          </div>
        </div>

        <div>
          {!isConnected ? (
            <div className="text-muted-foreground text-sm">Connect your wallet to see your balance</div>
          ) : fxUSDBalance === null ? (
            <div className="h-12 w-48 bg-secondary/50 rounded-lg animate-pulse" />
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-baseline space-x-2"
            >
              <h2 className="text-5xl font-display font-extrabold tracking-tight bg-gradient-to-br from-white to-white/60 bg-clip-text text-transparent">
                {formatCurrency(fxUSDBalance)}
              </h2>
              <span className="text-xl font-bold text-primary">fxUSD</span>
            </motion.div>
          )}
        </div>

        {walletAddress && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-4 flex items-center gap-2"
          >
            <span className="text-xs text-muted-foreground">Connected:</span>
            <a
              href={`https://basescan.org/address/${walletAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs font-mono text-primary hover:text-primary/80 transition-colors"
              title={walletAddress}
            >
              {truncateAddress(walletAddress)}
              <ExternalLink className="w-3 h-3" />
            </a>
          </motion.div>
        )}
      </div>

      <div className="bg-secondary/30 border-t border-border/50 p-4 relative z-10 backdrop-blur-md">
        <div className="flex items-center text-sm text-muted-foreground">
          <TrendingUp className="w-4 h-4 mr-2 text-primary" />
          {isConnected ? "Live wallet balance · fxUSD on Base" : "Connect MetaMask to pay workers directly"}
        </div>
      </div>
    </Card>
  );
}
