import { Request, Response } from "express";
import { CategorizerService } from "../services/categorizerService";
import { asyncHandler } from "../utils/asyncHandler";

const categorizerService = new CategorizerService();

export const categorize = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { thread_id, raw_query, use_scraping } = req.body;

    const result = await categorizerService.categorize(thread_id, raw_query, use_scraping);

    res.status(200).json(result);
  },
);

