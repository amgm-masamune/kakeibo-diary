import { z } from "zod";

export const CreatePaymentSchema = z.object({
  categoryId: z.string().min(1),
  amount: z.number().int().min(0),
  note: z.string().optional(),
});

export const UpdatePaymentSchema = z.object({
  id: z.string().optional(),
  categoryId: z.string().min(1),
  amount: z.number().int().min(0),
  note: z.string().optional(),
});

export const PaymentSummaryInputSchema = z.object({
  periodType: z.enum(["day", "month", "year", "custom"]),
  date: z.string().optional(),
  month: z.string().optional(),
  year: z.number().int().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type CreatePayment = z.infer<typeof CreatePaymentSchema>;
export type UpdatePayment = z.infer<typeof UpdatePaymentSchema>;
export type PaymentSummaryInput = z.infer<typeof PaymentSummaryInputSchema>;
