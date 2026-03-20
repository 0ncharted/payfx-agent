# PayFX Workspace

## Overview

PayFX — an AI payroll agent that pays remote workers in fxUSD stablecoin on Base blockchain.

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: JSON file (`db.json`) — no external DB needed
- **Blockchain**: ethers.js — BrowserProvider (MetaMask) on frontend; JsonRpcProvider on backend for read-only balance queries
- **Scheduler**: node-cron (identifies due workers daily at 9am; does NOT send txs)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, TailwindCSS, Framer Motion, React Hook Form

## Architecture — Wallet & Payroll

All blockchain transactions are signed and sent by the employer's **connected MetaMask wallet** via `window.ethereum` (ethers.js `BrowserProvider`). The backend does NOT hold any private key and does NOT send transactions.

### Payroll flow:
1. Employer clicks "Connect Wallet" → MetaMask prompts → address + live fxUSD balance shown on TreasuryCard
2. Employer clicks "Run Payroll Now":
   - `POST /api/payroll/run` → returns `dueWorkers[]` (workers whose nextPayDate ≤ today), advances their next pay dates
   - Frontend sends `transfer(workerAddress, netSalary)` on fxUSD contract for each worker via MetaMask
   - If worker has a savings rate > 0: frontend calls `approve(fxSAVE, savingsAmount)` then `deposit(savingsAmount, workerAddress)` on fxSAVE
   - `POST /api/payroll/log` → frontend sends completed tx hashes to backend for logging
3. App validates user is on Base network (chain ID 8453) before allowing payroll

### Contracts (Base mainnet):
- **fxUSD**: `0x55380fe7a1910dff29a47b622057ab4139da42c5` (ERC20)
- **fxSAVE**: `0x85DfBE8C834aE0451613E58604E6E165Abb5c4Db` (ERC4626-style deposit)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── payfx/              # React frontend dashboard
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── db.json                 # JSON file database (workers, transactions, treasury)
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── tsconfig.json
```

## Environment Variables

- `BASE_RPC_URL` — Base mainnet RPC URL (optional; used for server-side balance reads only)
- `INITIAL_TREASURY` — Starting fxUSD balance in DB (default: 1000, cosmetic only now)
- **`PRIVATE_KEY` is no longer used** — all transactions go through MetaMask

## API Endpoints

All endpoints at `/api`:

- `GET /api/treasury` — Treasury record from DB
- `POST /api/treasury/sync` — Sync a given `walletAddress` balance from chain (body: `{ walletAddress }`)
- `GET /api/workers` — All workers
- `POST /api/workers` — Add worker (includes `savingsRate`)
- `PUT /api/workers/:id` — Update worker
- `DELETE /api/workers/:id` — Delete worker
- `POST /api/payroll/run` — Identify workers due today, advance next pay dates, return `{ dueWorkers, message }`
- `POST /api/payroll/log` — Log completed transactions from frontend (body: `{ transactions: [...] }`)
- `GET /api/transactions` — Transaction history
- `DELETE /api/transactions/:id` — Delete a transaction

## Worker Savings Feature

Each worker can have a `savingsRate` of 0%, 10%, 20%, or 30%. When payroll runs:
- Net salary (`salary * (1 - rate)`) is transferred to the worker's wallet
- Savings portion (`salary * rate`) is deposited into fxSAVE on behalf of the worker
- Two separate transaction log entries are created (type: "salary" and type: "savings")
- Workers table shows estimated annual yield at 4% APY based on savings rate and pay frequency

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

- **Routes**: treasury, workers, payroll, transactions, health
- **Lib**: `db.ts` (JSON file DB), `blockchain.ts` (read-only ethers.js), `payroll.ts` (due worker detection)
- `pnpm --filter @workspace/api-server run dev`

### `artifacts/payfx` (`@workspace/payfx`)

- React dashboard with dark theme, green accents
- **TreasuryCard**: shows connected MetaMask wallet's live fxUSD balance
- **AddWorkerForm**: includes savings rate selector (0/10/20/30%)
- **WorkersTable**: inline edit/delete, savings rate column, estimated annual yield
- **TransactionHistory**: color-coded by status and type (salary=green, savings=emerald, failed=red)
- **useWallet hook**: MetaMask connect, network check, sendPayroll (handles transfer + fxSAVE deposit)
- `pnpm --filter @workspace/payfx run dev`

## Note on GitHub Integration

GitHub OAuth connector was proposed but dismissed by the user. To push to GitHub (`0ncharted/payfx-agent`), either:
1. Re-authorize via Replit's GitHub integration (connector:ccfg_github_01K4B9XD3VRVD2F99YM91YTCAF)
2. Use a GitHub PAT stored as secret `GITHUB_TOKEN` with git push via HTTPS
