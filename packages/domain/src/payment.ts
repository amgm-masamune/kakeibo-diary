import { z } from "zod";

export const PaymentSchema = z.object({
  id: z.string(),
  category: z.string().min(1),
  amount: z.number().int().nonnegative(),
  note: z.string().nullable().optional(),
  recordId: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreatePaymentSchema = z.object({
  category: z.string().min(1, "カテゴリは必須です"),
  amount: z.number().int().nonnegative("金額は0以上である必要があります"),
  note: z.string().optional(),
});

export type Payment = z.infer<typeof PaymentSchema>;
export type CreatePayment = z.infer<typeof CreatePaymentSchema>;

export const PAYMENT_CATEGORIES = [
  "食費",
  "交通費",
  "生活費",
  "娯楽費",
  "医療費",
  "衣類費",
  "教育費",
  "その他",
] as const;
