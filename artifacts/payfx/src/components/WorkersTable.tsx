import { useGetWorkers } from "@workspace/api-client-react";
import { formatCurrency, truncateAddress } from "@/lib/utils";
import { Card, Badge } from "@/components/ui-custom";
import { format } from "date-fns";
import { Users, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export function WorkersTable() {
  const { data: workers, isLoading, isError } = useGetWorkers();

  return (
    <Card className="flex flex-col">
      <div className="p-6 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-500/10 rounded-xl">
            <Users className="w-5 h-5 text-blue-400" />
          </div>
          <h2 className="text-xl font-display font-bold">Active Workers</h2>
        </div>
        <Badge variant="default" className="px-3 py-1">
          {workers?.length || 0} Total
        </Badge>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-muted-foreground uppercase bg-secondary/30 border-b border-border/50">
            <tr>
              <th className="px-6 py-4 font-semibold">Worker</th>
              <th className="px-6 py-4 font-semibold">Wallet</th>
              <th className="px-6 py-4 font-semibold">Salary</th>
              <th className="px-6 py-4 font-semibold">Frequency</th>
              <th className="px-6 py-4 font-semibold">Next Pay</th>
              <th className="px-6 py-4 font-semibold text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {isLoading && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                  <div className="flex justify-center items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span>Loading workers...</span>
                  </div>
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-destructive">
                  <div className="flex justify-center items-center space-x-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>Failed to load workers.</span>
                  </div>
                </td>
              </tr>
            )}
            {!isLoading && !isError && workers?.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                  No workers found. Add your first worker to get started.
                </td>
              </tr>
            )}
            {workers?.map((worker, idx) => (
              <motion.tr 
                key={worker.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="hover:bg-secondary/20 transition-colors"
              >
                <td className="px-6 py-4 font-medium text-foreground">{worker.name}</td>
                <td className="px-6 py-4 font-mono text-xs text-muted-foreground">
                  {truncateAddress(worker.walletAddress)}
                </td>
                <td className="px-6 py-4 font-medium text-primary">
                  {formatCurrency(worker.salaryAmount)} <span className="text-xs text-muted-foreground font-normal">fxUSD</span>
                </td>
                <td className="px-6 py-4 capitalize">{worker.payFrequency}</td>
                <td className="px-6 py-4">
                  {worker.nextPayDate ? format(new Date(worker.nextPayDate), 'MMM d, yyyy') : '-'}
                </td>
                <td className="px-6 py-4 text-right">
                  <Badge variant={worker.status === 'active' ? 'success' : 'default'}>
                    {worker.status}
                  </Badge>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
