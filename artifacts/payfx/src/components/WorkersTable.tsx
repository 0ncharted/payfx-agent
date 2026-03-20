import React, { useState } from "react";
import { useGetWorkers } from "@workspace/api-client-react";
import { formatCurrency, truncateAddress } from "@/lib/utils";
import { Card, Badge, Button, Input, Select } from "@/components/ui-custom";
import { format } from "date-fns";
import { Users, AlertCircle, Pencil, Trash2, X, Check, PiggyBank } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUpdateWorker, useDeleteWorker } from "@/hooks/use-payfx";

interface FailedPayment {
  workerId: string;
  reason: string;
}

interface EditState {
  name: string;
  walletAddress: string;
  salaryAmount: string;
  payFrequency: "weekly" | "monthly";
  savingsRate: string;
}

interface WorkersTableProps {
  failedPayments?: FailedPayment[];
}

function calcAnnualYield(salary: number, savingsRate: number, freq: string): number {
  const paymentsPerYear = freq === "weekly" ? 52 : 12;
  const annualSavings = salary * (savingsRate / 100) * paymentsPerYear;
  return annualSavings * 0.04;
}

export function WorkersTable({ failedPayments = [] }: WorkersTableProps) {
  const { data: workers, isLoading, isError } = useGetWorkers();
  const updateWorker = useUpdateWorker();
  const deleteWorker = useDeleteWorker();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>({
    name: "",
    walletAddress: "",
    salaryAmount: "",
    payFrequency: "monthly",
    savingsRate: "0",
  });
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const failedMap = new Map(failedPayments.map(f => [f.workerId, f.reason]));

  function startEdit(worker: {
    id: string;
    name: string;
    walletAddress: string;
    salaryAmount: number;
    payFrequency: string;
    savingsRate?: number;
  }) {
    setEditingId(worker.id);
    setEditState({
      name: worker.name,
      walletAddress: worker.walletAddress,
      salaryAmount: String(worker.salaryAmount),
      payFrequency: worker.payFrequency as "weekly" | "monthly",
      savingsRate: String(worker.savingsRate ?? 0),
    });
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function saveEdit(id: string) {
    await updateWorker.mutateAsync({
      id,
      data: {
        name: editState.name,
        walletAddress: editState.walletAddress,
        salaryAmount: Number(editState.salaryAmount),
        payFrequency: editState.payFrequency,
        savingsRate: Number(editState.savingsRate),
      },
    });
    setEditingId(null);
  }

  async function confirmDelete(id: string) {
    await deleteWorker.mutateAsync({ id });
    setDeletingId(null);
  }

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
              <th className="px-4 py-4 font-semibold">Worker</th>
              <th className="px-4 py-4 font-semibold">Wallet</th>
              <th className="px-4 py-4 font-semibold">Salary</th>
              <th className="px-4 py-4 font-semibold">Freq</th>
              <th className="px-4 py-4 font-semibold">Savings</th>
              <th className="px-4 py-4 font-semibold">Est. Yield/yr</th>
              <th className="px-4 py-4 font-semibold">Next Pay</th>
              <th className="px-4 py-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {isLoading && (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-muted-foreground">
                  <div className="flex justify-center items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span>Loading workers...</span>
                  </div>
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-destructive">
                  <div className="flex justify-center items-center space-x-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>Failed to load workers.</span>
                  </div>
                </td>
              </tr>
            )}
            {!isLoading && !isError && workers?.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-muted-foreground">
                  No workers found. Add your first worker to get started.
                </td>
              </tr>
            )}
            {workers?.map((worker, idx) => {
              const isEditing = editingId === worker.id;
              const isDeleting = deletingId === worker.id;
              const failureReason = failedMap.get(worker.id);
              const rate = (worker as { savingsRate?: number }).savingsRate ?? 0;
              const annualYield = calcAnnualYield(worker.salaryAmount, rate, worker.payFrequency);

              return (
                <React.Fragment key={worker.id}>
                  <motion.tr
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className={`transition-colors ${isEditing ? "bg-secondary/30" : "hover:bg-secondary/20"}`}
                  >
                    {isEditing ? (
                      <>
                        <td className="px-4 py-3">
                          <Input
                            value={editState.name}
                            onChange={e => setEditState(s => ({ ...s, name: e.target.value }))}
                            className="h-8 py-1 text-xs"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            value={editState.walletAddress}
                            onChange={e => setEditState(s => ({ ...s, walletAddress: e.target.value }))}
                            className="h-8 py-1 text-xs font-mono"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            type="number"
                            value={editState.salaryAmount}
                            onChange={e => setEditState(s => ({ ...s, salaryAmount: e.target.value }))}
                            className="h-8 py-1 text-xs"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Select
                            value={editState.payFrequency}
                            onChange={e =>
                              setEditState(s => ({ ...s, payFrequency: e.target.value as "weekly" | "monthly" }))
                            }
                            className="h-8 py-1 text-xs"
                          >
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                          </Select>
                        </td>
                        <td className="px-4 py-3">
                          <Select
                            value={editState.savingsRate}
                            onChange={e => setEditState(s => ({ ...s, savingsRate: e.target.value }))}
                            className="h-8 py-1 text-xs"
                          >
                            <option value="0">0%</option>
                            <option value="10">10%</option>
                            <option value="20">20%</option>
                            <option value="30">30%</option>
                          </Select>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground" colSpan={2}>—</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => saveEdit(worker.id)}
                              disabled={updateWorker.isPending}
                              className="p-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary transition-colors disabled:opacity-50"
                              title="Save"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="p-1.5 rounded-lg hover:bg-secondary/60 text-muted-foreground transition-colors"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-4 font-medium text-foreground">{worker.name}</td>
                        <td className="px-4 py-4 font-mono text-xs text-muted-foreground">
                          {truncateAddress(worker.walletAddress)}
                        </td>
                        <td className="px-4 py-4 font-medium text-primary">
                          {formatCurrency(worker.salaryAmount)}{" "}
                          <span className="text-xs text-muted-foreground font-normal">fxUSD</span>
                        </td>
                        <td className="px-4 py-4 capitalize">{worker.payFrequency}</td>
                        <td className="px-4 py-4">
                          {rate > 0 ? (
                            <span className="flex items-center gap-1 text-emerald-400 font-medium">
                              <PiggyBank className="w-3.5 h-3.5" />
                              {rate}%
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          {annualYield > 0 ? (
                            <span className="text-emerald-400 font-medium text-xs">
                              +{formatCurrency(annualYield)} fxUSD
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          {worker.nextPayDate ? format(new Date(worker.nextPayDate), "MMM d, yyyy") : "-"}
                        </td>
                        <td className="px-4 py-4 text-right">
                          {isDeleting ? (
                            <div className="flex items-center justify-end gap-1">
                              <span className="text-xs text-destructive mr-1">Delete?</span>
                              <button
                                onClick={() => confirmDelete(worker.id)}
                                disabled={deleteWorker.isPending}
                                className="p-1.5 rounded-lg bg-destructive/10 hover:bg-destructive/20 text-destructive transition-colors disabled:opacity-50"
                                title="Confirm delete"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeletingId(null)}
                                className="p-1.5 rounded-lg hover:bg-secondary/60 text-muted-foreground transition-colors"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => startEdit(worker)}
                                className="p-1.5 rounded-lg hover:bg-secondary/60 text-muted-foreground hover:text-foreground transition-colors"
                                title="Edit worker"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeletingId(worker.id)}
                                className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                                title="Delete worker"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </>
                    )}
                  </motion.tr>

                  <AnimatePresence>
                    {failureReason && !isEditing && (
                      <motion.tr
                        key={`${worker.id}-error`}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        <td colSpan={8} className="px-4 py-2 bg-destructive/5 border-t-0">
                          <div className="flex items-center gap-2 text-xs text-destructive font-medium">
                            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                            Payment failed — {failureReason}
                          </div>
                        </td>
                      </motion.tr>
                    )}
                  </AnimatePresence>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
