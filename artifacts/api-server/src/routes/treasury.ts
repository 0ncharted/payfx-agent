import { Router, type IRouter } from "express";
import { readDb } from "../lib/db.js";

const router: IRouter = Router();

router.get("/treasury", (_req, res) => {
  const db = readDb();
  res.json(db.treasury);
});

export default router;
