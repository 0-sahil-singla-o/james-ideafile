import { z } from "zod";

export const categorizeSchema = z
  .object({
    thread_id: z
      .string()
      .uuid({ message: "Invalid or missing thread session token." }),
    raw_query: z
      .string()
      .trim()
      .min(1, { message: "Query string cannot be empty." })
      .max(500, { message: "Query exceeds safe triage length." })
      .refine((value) => /[a-zA-Z0-9]/.test(value), {
        message: "Query must contain at least one letter or number",
      }),
    use_scraping: z
      .boolean()
      .optional()
      .default(true),
  })
  .strict();

export const SubcategoryCodeEnum = z.enum([
  // 1. PLACE (6)
  '1A', '1B', '1C', '1D', '1E', '1F',
  // 2. BRAND (12)
  '2A', '2C', '2D', '2E', '2H', '2I', '2J', '2K', '2L', '2M', '2N', '2O',
  // 3. MEDIA (6)
  '3A', '3B', '3C', '3E', '3F', '3G',
  // 4. ASSETS (6)
  '4A', '4B', '4C', '4D', '4E', '4F',
  // 5. MATTER (6)
  '5A', '5B', '5C', '5D', '5E', '5F',
  // 7. ERA (7)
  '7A', '7B', '7C', '7D', '7E', '7F', '7G',
  // 8. THEORY (7)
  '8A', '8B', '8C', '8D', '8E', '8F', '8G',
  // 9. PERSONA (14)
  '9A', '9B', '9C', '9F', '9G', '9H', '9I', '9J', '9K', '9N', '9O', '9P', '9Q', '9R',
  // 10. EVENT (6)
  '10A', '10B', '10C', '10E', '10F', '10G',
  // 11. PURSUIT (23)
  '11A', '11B', '11C', '11D', '11E', '11F', '11G', '11H', '11I', '11J', '11K', '11L', '11M', '11N', '11O', '11P', '11Q', '11R', '11S', '11T', '11BB', '11CC', '11EE',
  // 12. FIELD (12)
  '12A', '12B', '12C', '12D', '12E', '12F', '12G', '12H', '12I', '12J', '12K', '12L',
  // 13. TECHNOLOGY (9)
  '13A', '13B', '13C', '13D', '13E', '13F', '13G', '13H', '13I'
]);

export const SubcategoryWeightSchema = z.object({
  code: SubcategoryCodeEnum,
  name: z.string(),
  weight: z.number().min(0).max(1).describe("Raw similarity score, e.g., 0.74"),
  is_gemini_prediction: z.boolean().optional()
});

export const DeepRoutingResponseSchema = z.object({
  global_category: z.enum([
    'PLACE', 'BRAND', 'MEDIA', 'ASSETS', 'MATTER', 
    'ERA', 'THEORY', 'PERSONA', 'EVENT', 'PURSUIT', 
    'FIELD', 'TECHNOLOGY'
  ]),
  subcategory_code: SubcategoryCodeEnum,
  subcategory_name: z.string(),
  routing_tier: z.enum(['Tier 1', 'Tier 2', 'Tier 3', 'Tier 4']),
  resolution_path: z.string().describe("Explanation of tie-breaker rules or cascade logic applied"),
  considered_subcategory_weights: z.array(SubcategoryWeightSchema)
    .describe("Ranked list of other subcategories scored during classification. Variable length, capped at 5 — only genuinely relevant candidates, not a fixed count.")
});

export type DeepRoutingResponse = z.infer<typeof DeepRoutingResponseSchema>;
