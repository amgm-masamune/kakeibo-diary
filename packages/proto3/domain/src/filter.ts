import { z } from "zod";

export const filterConditionsSchema = z.object({
  tagIds: z.array(z.string()).optional(),
  excludeTagIds: z.array(z.string()).optional(),
  parentId: z.string().optional().nullable(),
});
export type FilterConditions = z.infer<typeof filterConditionsSchema>;

export const savedFilterNameSchema = z
  .string()
  .trim()
  .min(1, "フィルタ名を入力してください")
  .max(50);

export const createSavedFilterInputSchema = z.object({
  name: savedFilterNameSchema,
  conditions: filterConditionsSchema,
});

export const updateSavedFilterInputSchema = z.object({
  id: z.string(),
  name: savedFilterNameSchema.optional(),
  conditions: filterConditionsSchema.optional(),
});
