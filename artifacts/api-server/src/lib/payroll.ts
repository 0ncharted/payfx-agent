import { v4 as uuidv4 } from "uuid";
import { readDb, writeDb, Worker, Transaction } from "./db.js";
import { sendFxUSD, getFxUSDBalance, getAgentWalletAddress } from "./blockchain.js";

function isPaymentDue(worker: Worker): boolean {
  const today = new Date();
  const payDate = new Date(worker.nextPayDate);
  today.setHours(0, 0, 0, 0);
  payDate.setHours(0, 0, 0, 0);
  return payDate <= today && worker.status === "active";
}

function addDays(dateStr: string, days: number): string {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0]!;
}

export async function runPayroll(): Promise<{
  processed: number;
  totalPaid: number;
  transactions: Transaction[];
  message: string;
}> {
  const db = readDb();
  const dueWorkers = db.workers.filter(isPaymentDue);
  const newTransactions: Transaction[] = [];
  let totalPaid = 0;

  for (const worker of dueWorkers) {
    if (worker.salaryAmount > db.treasury.balance) {
      const failedTx: Transaction = {
        id: uuidv4(),
        workerId: worker.id,
        workerName: worker.name,
        amount: worker.salaryAmount,
        txHash: "0x0000000000000000000000000000000000000000000000000000000000000000",
        timestamp: new Date().toISOString(),
        status: "failed",
        failureReason: "Insufficient fxUSD balance",
      };
      newTransactions.push(failedTx);
      console.log(`[payroll] Skipping ${worker.name} — insufficient balance (need ${worker.salaryAmount}, have ${db.treasury.balance})`);
      continue;
    }

    try {
      const { txHash, simulated } = await sendFxUSD(worker.walletAddress, worker.salaryAmount);

      const transaction: Transaction = {
        id: uuidv4(),
        workerId: worker.id,
        workerName: worker.name,
        amount: worker.salaryAmount,
        txHash,
        timestamp: new Date().toISOString(),
        status: simulated ? "simulated" : "confirmed",
      };

      newTransactions.push(transaction);
      db.treasury.balance -= worker.salaryAmount;
      totalPaid += worker.salaryAmount;

      const workerIdx = db.workers.findIndex(w => w.id === worker.id);
      if (workerIdx >= 0) {
        const daysToAdd = worker.payFrequency === "weekly" ? 7 : 30;
        db.workers[workerIdx]!.nextPayDate = addDays(worker.nextPayDate, daysToAdd);
      }
    } catch (err) {
      const failedTx: Transaction = {
        id: uuidv4(),
        workerId: worker.id,
        workerName: worker.name,
        amount: worker.salaryAmount,
        txHash: "0x0000000000000000000000000000000000000000000000000000000000000000",
        timestamp: new Date().toISOString(),
        status: "failed",
        failureReason: err instanceof Error ? err.message : "Transaction failed",
      };
      newTransactions.push(failedTx);
      console.error(`[payroll] Payment to ${worker.name} failed:`, err);
    }
  }

  db.transactions = [...newTransactions, ...db.transactions];

  const walletAddress = getAgentWalletAddress();
  if (walletAddress && totalPaid > 0) {
    const onchainBalance = await getFxUSDBalance(walletAddress);
    if (onchainBalance !== null) {
      db.treasury.balance = onchainBalance;
      db.treasury.walletAddress = walletAddress;
      db.treasury.onchain = true;
    }
  }

  writeDb(db);

  const successful = newTransactions.filter(t => t.status !== "failed").length;
  const failed = newTransactions.filter(t => t.status === "failed").length;

  let message: string;
  if (dueWorkers.length === 0) {
    message = "No workers due for payment today";
  } else if (failed === 0) {
    message = `Successfully paid ${successful} worker(s) totaling ${totalPaid} fxUSD`;
  } else if (successful === 0) {
    message = `All ${failed} payment(s) failed — check treasury balance`;
  } else {
    message = `Paid ${successful} worker(s) (${totalPaid} fxUSD). ${failed} payment(s) failed.`;
  }

  return {
    processed: successful,
    totalPaid,
    transactions: newTransactions,
    message,
  };
}
