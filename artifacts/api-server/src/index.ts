import app from "./app.js";
import cron from "node-cron";
import { runPayroll } from "./lib/payroll.js";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

cron.schedule("0 9 * * *", async () => {
  console.log("[cron] Running scheduled payroll at 9am...");
  try {
    const result = await runPayroll();
    console.log(`[cron] Payroll complete: ${result.message}`);
  } catch (err) {
    console.error("[cron] Payroll failed:", err);
  }
});

app.listen(port, () => {
  console.log(`[PayFX] Server listening on port ${port}`);
  console.log(`[PayFX] Payroll scheduler active — runs daily at 9:00 AM`);
});
