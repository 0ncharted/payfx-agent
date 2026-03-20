import app from "./app.js";
import cron from "node-cron";
import { runPayroll } from "./lib/payroll.js";

const rawPort = process.env["PORT"] ?? "8080";
const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

cron.schedule("0 9 * * *", () => {
  console.log("[cron] Scheduled payroll trigger — identifying workers due today...");
  try {
    const result = runPayroll();
    console.log(`[cron] ${result.message} — ${result.dueWorkers.length} worker(s) queued for next frontend payroll run`);
  } catch (err) {
    console.error("[cron] Payroll trigger failed:", err);
  }
});

app.listen(port, () => {
  console.log(`[PayFX] Server listening on port ${port}`);
  console.log(`[PayFX] Payroll scheduler active — runs daily at 9:00 AM`);
});
