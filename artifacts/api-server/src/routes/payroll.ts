import { Router, type IRouter } from "express";
import { runPayroll } from "../lib/payroll.js";

const router: IRouter = Router();

router.post("/payroll/run", async (_req, res) => {
  try {
    const result = await runPayroll();
    res.json(result);
  } catch (err) {
    console.error("[payroll] Error running payroll:", err);
    res.status(500).json({ error: "Failed to run payroll" });
  }
});

export default router;
