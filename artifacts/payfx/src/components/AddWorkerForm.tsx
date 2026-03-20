import React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAddWorker } from "@/hooks/use-payfx";
import { Card, Input, Label, Select, Button } from "@/components/ui-custom";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Wallet, DollarSign, Calendar, PiggyBank } from "lucide-react";

const addWorkerSchema = z.object({
  name: z.string().min(2, "Name is required"),
  walletAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Must be a valid EVM address (0x...)"),
  salaryAmount: z.coerce.number().positive("Salary must be greater than 0"),
  payFrequency: z.enum(["weekly", "monthly"]),
  savingsRate: z.coerce.number().min(0).max(100),
  nextPayDate: z.string().min(1, "Next pay date is required"),
});

type AddWorkerFormValues = z.infer<typeof addWorkerSchema>;

export function AddWorkerForm() {
  const { toast } = useToast();
  const addWorkerMutation = useAddWorker();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddWorkerFormValues>({
    resolver: zodResolver(addWorkerSchema),
    defaultValues: {
      payFrequency: "monthly",
      savingsRate: 0,
    },
  });

  const onSubmit = async (data: AddWorkerFormValues) => {
    try {
      await addWorkerMutation.mutateAsync({ data });
      toast({
        title: "Worker Added",
        description: `${data.name} has been successfully added to payroll.`,
      });
      reset();
    } catch {
      toast({
        title: "Error",
        description: "Failed to add worker. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-2 bg-primary/10 rounded-xl">
          <UserPlus className="w-5 h-5 text-primary" />
        </div>
        <h2 className="text-xl font-display font-bold">Add New Worker</h2>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <Label htmlFor="name">Worker Name</Label>
            <Input
              id="name"
              placeholder="Alice Johnson"
              {...register("name")}
            />
            {errors.name && <p className="text-destructive text-xs font-medium">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="walletAddress">Wallet Address</Label>
            <div className="relative">
              <Wallet className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="walletAddress"
                className="pl-9 font-mono text-sm"
                placeholder="0x..."
                {...register("walletAddress")}
              />
            </div>
            {errors.walletAddress && <p className="text-destructive text-xs font-medium">{errors.walletAddress.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="salaryAmount">Salary Amount (fxUSD)</Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="salaryAmount"
                type="number"
                step="0.01"
                className="pl-9"
                placeholder="2500.00"
                {...register("salaryAmount")}
              />
            </div>
            {errors.salaryAmount && <p className="text-destructive text-xs font-medium">{errors.salaryAmount.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="payFrequency">Pay Frequency</Label>
            <Select id="payFrequency" {...register("payFrequency")}>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </Select>
            {errors.payFrequency && <p className="text-destructive text-xs font-medium">{errors.payFrequency.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="savingsRate" className="flex items-center gap-1.5">
              <PiggyBank className="w-3.5 h-3.5 text-primary" />
              Savings Rate (fxSAVE)
            </Label>
            <Select id="savingsRate" {...register("savingsRate")}>
              <option value={0}>0% — No savings</option>
              <option value={10}>10% — Conservative</option>
              <option value={20}>20% — Moderate</option>
              <option value={30}>30% — Aggressive</option>
            </Select>
            {errors.savingsRate && <p className="text-destructive text-xs font-medium">{errors.savingsRate.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="nextPayDate">Next Pay Date</Label>
            <div className="relative">
              <Calendar className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="nextPayDate"
                type="date"
                className="pl-9 [&::-webkit-calendar-picker-indicator]:filter [&::-webkit-calendar-picker-indicator]:invert"
                {...register("nextPayDate")}
              />
            </div>
            {errors.nextPayDate && <p className="text-destructive text-xs font-medium">{errors.nextPayDate.message}</p>}
          </div>
        </div>

        <Button
          type="submit"
          className="w-full mt-4"
          isLoading={isSubmitting || addWorkerMutation.isPending}
        >
          Add to Payroll
        </Button>
      </form>
    </Card>
  );
}
