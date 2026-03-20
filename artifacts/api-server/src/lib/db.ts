import fs from "fs";
import path from "path";

const DB_PATH = path.join(process.cwd(), "db.json");

export interface Worker {
  id: string;
  name: string;
  walletAddress: string;
  salaryAmount: number;
  payFrequency: "weekly" | "monthly";
  savingsRate: number;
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
  type?: "salary" | "savings";
  failureReason?: string;
}

export interface DB {
  treasury: {
    balance: number;
    currency: string;
    walletAddress?: string;
    onchain?: boolean;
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
