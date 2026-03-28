import { Router, type IRouter } from "express";
import healthRouter from "./health";
import locallensRouter from "./locallens";

const router: IRouter = Router();

router.use(healthRouter);
router.use(locallensRouter);

export default router;
