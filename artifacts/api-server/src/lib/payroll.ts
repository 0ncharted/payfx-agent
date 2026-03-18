import { v4 as uuidv4 } from "uuid";
import { readDb, writeDb, Worker, Transaction } from "./db.js";
import { sendPayment } from "./blockchain.js";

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
    const { txHash } = await sendPayment(worker.walletAddress, worker.salaryAmount);

    const transaction: Transaction = {
      id: uuidv4(),
      workerId: worker.id,
      workerName: worker.name,
      amount: worker.salaryAmount,
      txHash,
      timestamp: new Date().toISOString(),
      status: "confirmed",
    };

    newTransactions.push(transaction);
    db.treasury.balance -= worker.salaryAmount;
    totalPaid += worker.salaryAmount;

    const workerIdx = db.workers.findIndex(w => w.id === worker.id);
    if (workerIdx >= 0) {
      const daysToAdd = worker.payFrequency === "weekly" ? 7 : 30;
      db.workers[workerIdx]!.nextPayDate = addDays(worker.nextPayDate, daysToAdd);
    }
  }

  db.transactions = [...newTransactions, ...db.transactions];
  writeDb(db);

  return {
    processed: dueWorkers.length,
    totalPaid,
    transactions: newTransactions,
    message:
      dueWorkers.length === 0
        ? "No workers due for payment today"
        : `Successfully paid ${dueWorkers.length} worker(s) totaling ${totalPaid} fxUSD`,
  };
}
