import { Router, type IRouter } from "express";
import healthRouter from "./health";
import overRouter from "./over";

const router: IRouter = Router();

router.use(healthRouter);
router.use(overRouter);

export default router;
