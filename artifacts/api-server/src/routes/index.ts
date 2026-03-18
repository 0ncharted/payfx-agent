import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import treasuryRouter from "./treasury.js";
import workersRouter from "./workers.js";
import payrollRouter from "./payroll.js";
import transactionsRouter from "./transactions.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(treasuryRouter);
router.use(workersRouter);
router.use(payrollRouter);
router.use(transactionsRouter);

export default router;
