import { Router, type IRouter } from "express";
import healthRouter from "./health";
import handbooksRouter from "./handbooks";

const router: IRouter = Router();

router.use(healthRouter);
router.use(handbooksRouter);

export default router;
