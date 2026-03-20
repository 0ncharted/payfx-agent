import { readDb, writeDb, Worker } from "./db.js";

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

export function runPayroll(): { dueWorkers: Worker[]; message: string } {
  const db = readDb();
  const dueWorkers = db.workers.filter(isPaymentDue);

  for (const worker of dueWorkers) {
    const idx = db.workers.findIndex(w => w.id === worker.id);
    if (idx >= 0) {
      const daysToAdd = worker.payFrequency === "weekly" ? 7 : 30;
      db.workers[idx]!.nextPayDate = addDays(worker.nextPayDate, daysToAdd);
    }
  }

  writeDb(db);

  const message =
    dueWorkers.length === 0
      ? "No workers due for payment today"
      : `${dueWorkers.length} worker(s) due for payment`;

  return { dueWorkers, message };
}
