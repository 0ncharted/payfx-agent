import { Router, type IRouter } from "express";
import { readDb } from "../lib/db.js";

const router: IRouter = Router();

router.get("/transactions", (_req, res) => {
  const db = readDb();
  res.json(db.transactions);
});

export default router;
