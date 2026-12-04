import { Router } from "express";
import categorizerRoutes from "./categorizerRoutes";
const router = Router();

router.use("/api/classify", categorizerRoutes);

export default router;
