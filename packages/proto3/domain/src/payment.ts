import { z } from "zod";

export const paymentAmountSchema = z
  .number()
  .int("金額は整数で指定してください")
  .nonnegative("金額は0以上で指定してください");

export const paymentCategorySchema = z
  .string()
  .trim()
  .min(1, "カテゴリを入力してください")
  .max(50, "カテゴリは50文字以内で入力してください");

export const createPaymentInputSchema = z.object({
  recordId: z.string(),
  category: paymentCategorySchema,
  amount: paymentAmountSchema,
  note: z.string().optional().nullable(),
});

export const updatePaymentInputSchema = z.object({
  id: z.string(),
  category: paymentCategorySchema.optional(),
  amount: paymentAmountSchema.optional(),
  note: z.string().optional().nullable(),
});
