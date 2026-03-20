import { Router, type IRouter } from "express";
import { readDb, writeDb } from "../lib/db.js";
import { getFxUSDBalance } from "../lib/blockchain.js";

const router: IRouter = Router();

router.get("/treasury", (_req, res) => {
  const db = readDb();
  res.json(db.treasury);
});

router.post("/treasury/sync", async (req, res) => {
  const { walletAddress } = req.body as { walletAddress?: string };

  if (!walletAddress) {
    res.status(400).json({ error: "walletAddress is required" });
    return;
  }

  const onchainBalance = await getFxUSDBalance(walletAddress);
  if (onchainBalance === null) {
    res.status(502).json({ error: "Failed to fetch balance from blockchain. Check BASE_RPC_URL." });
    return;
  }

  const db = readDb();
  db.treasury.balance = onchainBalance;
  db.treasury.walletAddress = walletAddress;
  db.treasury.onchain = true;
  writeDb(db);

  res.json(db.treasury);
});

export default router;
