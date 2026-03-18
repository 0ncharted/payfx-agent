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
- **Blockchain**: ethers.js (simulated; ready for real PRIVATE_KEY + BASE_RPC_URL)
- **Scheduler**: node-cron (runs payroll daily at 9am)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, TailwindCSS, Framer Motion, React Hook Form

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

- `PRIVATE_KEY` — Base wallet private key (placeholder for live blockchain txns)
- `BASE_RPC_URL` — Base mainnet RPC URL (placeholder for live blockchain txns)
- `INITIAL_TREASURY` — Starting fxUSD balance (default: 1000)

## API Endpoints

All endpoints at `/api`:

- `GET /api/treasury` — Treasury balance
- `GET /api/workers` — All workers
- `POST /api/workers` — Add worker
- `POST /api/payroll/run` — Run payroll for workers due today
- `GET /api/transactions` — Transaction history

## Payroll Logic

When payroll runs:
1. Workers with `nextPayDate <= today` and `status: "active"` are paid
2. Treasury balance is deducted
3. Fake tx hash generated (0x + 64 hex chars) — linked to Basescan
4. Worker's nextPayDate advanced (7 days for weekly, 30 for monthly)
5. Transaction logged to db.json

Cron scheduler fires daily at 9:00 AM UTC automatically.

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

- **Routes**: treasury, workers, payroll, transactions, health
- **Lib**: `db.ts` (JSON file DB), `blockchain.ts` (ethers.js), `payroll.ts` (payroll logic)
- `pnpm --filter @workspace/api-server run dev`

### `artifacts/payfx` (`@workspace/payfx`)

- React dashboard with dark theme, green accents
- Treasury balance, Add Worker form, Workers table, Transaction history
- "Run Payroll Now" button
- `pnpm --filter @workspace/payfx run dev`
