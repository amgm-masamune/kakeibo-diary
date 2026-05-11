import { z } from "zod";

export const PaymentCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string().nullable(),
  isSystemDefined: z.boolean(),
  isDeletable: z.boolean(),
});

export const CreatePaymentCategorySchema = z.object({
  name: z.string().min(1),
  color: z.string().optional(),
});

export const UpdatePaymentCategorySchema = z.object({
  id: z.string(),
  name: z.string().min(1).optional(),
  color: z.string().nullable().optional(),
});

export type PaymentCategory = z.infer<typeof PaymentCategorySchema>;
export type CreatePaymentCategory = z.infer<typeof CreatePaymentCategorySchema>;
export type UpdatePaymentCategory = z.infer<typeof UpdatePaymentCategorySchema>;
