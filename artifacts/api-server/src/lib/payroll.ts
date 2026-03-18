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
    totalPaid += worker.salaryAmount;

    const workerIdx = db.workers.findIndex(w => w.id === worker.id);
    if (workerIdx >= 0) {
      const daysToAdd = worker.payFrequency === "weekly" ? 7 : 30;
      db.workers[workerIdx]!.nextPayDate = addDays(worker.nextPayDate, daysToAdd);
    }
  }

  db.transactions = [...newTransactions, ...db.transactions];

  const walletAddress = getAgentWalletAddress();
  if (walletAddress) {
    const onchainBalance = await getFxUSDBalance(walletAddress);
    if (onchainBalance !== null) {
      db.treasury.balance = onchainBalance;
      db.treasury.walletAddress = walletAddress;
      db.treasury.onchain = true;
    } else {
      db.treasury.balance -= totalPaid;
    }
  } else {
    db.treasury.balance -= totalPaid;
  }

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
