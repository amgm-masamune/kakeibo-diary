import { z } from "zod";

export const SYSTEM_TAG_NAMES = {
  DAILY: "デイリー",
  MONTHLY: "マンスリー",
  YEARLY: "年間",
  SLEEP: "睡眠",
  PAYMENT: "支払い",
  MEAL: "食事",
  TRANSPORT: "移動",
} as const;

export const NON_DELETABLE_TAGS = [
  SYSTEM_TAG_NAMES.DAILY,
  SYSTEM_TAG_NAMES.MONTHLY,
  SYSTEM_TAG_NAMES.YEARLY,
  SYSTEM_TAG_NAMES.SLEEP,
  SYSTEM_TAG_NAMES.PAYMENT,
] as const;

export const tagNameSchema = z
  .string()
  .trim()
  .min(1, "タグ名を入力してください")
  .max(50, "タグ名は50文字以内で入力してください");

export const createTagInputSchema = z.object({
  name: tagNameSchema,
  color: z.string().optional().nullable(),
});

export const updateTagInputSchema = z.object({
  id: z.string(),
  name: tagNameSchema.optional(),
  color: z.string().optional().nullable(),
});
