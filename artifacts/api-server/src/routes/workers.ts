import { Router, type IRouter } from "express";
import { v4 as uuidv4 } from "uuid";
import { readDb, writeDb, Worker } from "../lib/db.js";
import { AddWorkerBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/workers", (_req, res) => {
  const db = readDb();
  res.json(db.workers);
});

router.post("/workers", (req, res) => {
  const parsed = AddWorkerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const worker: Worker = {
    id: uuidv4(),
    name: data.name,
    walletAddress: data.walletAddress,
    salaryAmount: data.salaryAmount,
    payFrequency: data.payFrequency as "weekly" | "monthly",
    savingsRate: (data as { savingsRate?: number }).savingsRate ?? 0,
    nextPayDate: data.nextPayDate,
    status: "active",
    createdAt: new Date().toISOString(),
  };

  const db = readDb();
  db.workers.push(worker);
  writeDb(db);

  res.status(201).json(worker);
});

router.put("/workers/:id", (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const idx = db.workers.findIndex(w => w.id === id);

  if (idx < 0) {
    res.status(404).json({ error: "Worker not found" });
    return;
  }

  const allowed = ["name", "walletAddress", "salaryAmount", "payFrequency", "savingsRate"] as const;
  const updates: Partial<Worker> = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      (updates as Record<string, unknown>)[key] = req.body[key];
    }
  }

  db.workers[idx] = { ...db.workers[idx]!, ...updates };
  writeDb(db);

  res.json(db.workers[idx]);
});

router.delete("/workers/:id", (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const idx = db.workers.findIndex(w => w.id === id);

  if (idx < 0) {
    res.status(404).json({ error: "Worker not found" });
    return;
  }

  db.workers.splice(idx, 1);
  writeDb(db);

  res.json({ success: true });
});

export default router;
