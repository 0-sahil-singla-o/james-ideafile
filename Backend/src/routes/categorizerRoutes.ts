import { Router } from "express";
import { categorize } from "../controllers/categorizerController";
import { validateRequest } from "../middleware/validateRequest";
import { categorizeSchema } from "../validators/categorizerValidator";

const router = Router();

router.post("/", validateRequest(categorizeSchema), categorize);

export default router;
