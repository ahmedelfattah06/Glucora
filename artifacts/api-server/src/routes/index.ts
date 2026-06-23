import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import glucoseRouter from "./glucose";
import medicationsRouter from "./medications";
import journalRouter from "./journal";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/glucose", glucoseRouter);
router.use("/medications", medicationsRouter);
router.use("/journal", journalRouter);
router.use("/dashboard", dashboardRouter);

export default router;
