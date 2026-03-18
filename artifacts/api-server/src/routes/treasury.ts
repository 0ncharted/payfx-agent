import { Router, type IRouter } from "express";
import { readDb, writeDb } from "../lib/db.js";
import { getFxUSDBalance, getAgentWalletAddress } from "../lib/blockchain.js";

const router: IRouter = Router();

router.get("/treasury", async (_req, res) => {
  const db = readDb();

  const walletAddress = getAgentWalletAddress();
  if (walletAddress) {
    const onchainBalance = await getFxUSDBalance(walletAddress);
    if (onchainBalance !== null) {
      db.treasury.balance = onchainBalance;
      db.treasury.walletAddress = walletAddress;
      db.treasury.onchain = true;
      writeDb(db);
    } else if (!db.treasury.walletAddress) {
      db.treasury.walletAddress = walletAddress;
    }
  }

  res.json(db.treasury);
});

router.post("/treasury/sync", async (_req, res) => {
  const db = readDb();

  const walletAddress = getAgentWalletAddress();
  if (!walletAddress) {
    res.status(400).json({
      error: "No wallet configured. Set PRIVATE_KEY environment variable to enable onchain sync.",
    });
    return;
  }

  const onchainBalance = await getFxUSDBalance(walletAddress);
  if (onchainBalance === null) {
    res.status(502).json({
      error: "Failed to fetch balance from blockchain. Check BASE_RPC_URL environment variable.",
    });
    return;
  }

  db.treasury.balance = onchainBalance;
  db.treasury.walletAddress = walletAddress;
  db.treasury.onchain = true;
  writeDb(db);

  res.json(db.treasury);
});

export default router;
