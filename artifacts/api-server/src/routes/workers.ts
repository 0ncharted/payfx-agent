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
    nextPayDate: data.nextPayDate,
    status: "active",
    createdAt: new Date().toISOString(),
  };

  const db = readDb();
  db.workers.push(worker);
  writeDb(db);

  res.status(201).json(worker);
});

export default router;
