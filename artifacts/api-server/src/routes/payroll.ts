import { Router, type IRouter } from "express";
import { v4 as uuidv4 } from "uuid";
import { runPayroll } from "../lib/payroll.js";
import { readDb, writeDb, Transaction } from "../lib/db.js";

const router: IRouter = Router();

router.post("/payroll/run", (_req, res) => {
  try {
    const result = runPayroll();
    res.json(result);
  } catch (err) {
    console.error("[payroll] Error running payroll:", err);
    res.status(500).json({ error: "Failed to run payroll" });
  }
});

router.post("/payroll/log", (req, res) => {
  try {
    const { transactions: entries } = req.body as {
      transactions: Array<{
        workerId: string;
        workerName: string;
        amount: number;
        txHash: string;
        status: string;
        type: "salary" | "savings";
        failureReason?: string;
      }>;
    };

    if (!Array.isArray(entries)) {
      res.status(400).json({ error: "transactions must be an array" });
      return;
    }

    const db = readDb();
    const newTransactions: Transaction[] = entries.map(entry => ({
      id: uuidv4(),
      workerId: entry.workerId,
      workerName: entry.workerName,
      amount: entry.amount,
      txHash: entry.txHash,
      timestamp: new Date().toISOString(),
      status: entry.status,
      type: entry.type,
      failureReason: entry.failureReason,
    }));

    db.transactions = [...newTransactions, ...db.transactions];
    writeDb(db);

    res.json({ success: true, transactions: newTransactions });
  } catch (err) {
    console.error("[payroll] Error logging transactions:", err);
    res.status(500).json({ error: "Failed to log transactions" });
  }
});

export default router;
