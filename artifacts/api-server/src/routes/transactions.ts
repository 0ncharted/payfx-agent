import { Router, type IRouter } from "express";
import { readDb, writeDb } from "../lib/db.js";

const router: IRouter = Router();

router.get("/transactions", (_req, res) => {
  const db = readDb();
  res.json(db.transactions);
});

router.delete("/transactions/:id", (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const idx = db.transactions.findIndex(t => t.id === id);

  if (idx < 0) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  db.transactions.splice(idx, 1);
  writeDb(db);

  res.json({ success: true });
});

export default router;
