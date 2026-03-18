import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(__dirname, "../../../../db.json");

export interface Worker {
  id: string;
  name: string;
  walletAddress: string;
  salaryAmount: number;
  payFrequency: "weekly" | "monthly";
  nextPayDate: string;
  status: "active" | "inactive";
  createdAt: string;
}

export interface Transaction {
  id: string;
  workerId: string;
  workerName: string;
  amount: number;
  txHash: string;
  timestamp: string;
  status: string;
}

export interface DB {
  treasury: {
    balance: number;
    currency: string;
  };
  workers: Worker[];
  transactions: Transaction[];
}

function ensureDb(): DB {
  if (!fs.existsSync(DB_PATH)) {
    const initial: DB = {
      treasury: {
        balance: Number(process.env["INITIAL_TREASURY"] ?? 1000),
        currency: "fxUSD",
      },
      workers: [],
      transactions: [],
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw) as DB;
}

export function readDb(): DB {
  return ensureDb();
}

export function writeDb(data: DB): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}
