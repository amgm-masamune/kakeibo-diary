import { z } from "zod";
import { CreatePaymentSchema, UpdatePaymentSchema } from "./payment.js";

export const RecordTypeSchema = z.enum([
  "ACTIVITY",
  "DAILY_ACTIVITY",
  "MONTHLY_ACTIVITY",
  "YEARLY_ACTIVITY",
  "PROJECT",
]);
export type RecordType = z.infer<typeof RecordTypeSchema>;

// ---- Activity ----
export const CreateActivityInputSchema = z.object({
  title: z.string().min(1),
  body: z.string().optional(),
  parentId: z.string().optional(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime().optional(),
  dailyId: z.string().min(1),
  tagIds: z.array(z.string()).optional(),
  payments: z.array(CreatePaymentSchema).optional(),
  location: z.string().optional(),
});

export const UpdateActivityInputSchema = z.object({
  id: z.string(),
  title: z.string().min(1).optional(),
  body: z.string().optional(),
  parentId: z.string().nullable().optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().nullable().optional(),
  dailyId: z.string().optional(),
  tagIds: z.array(z.string()).optional(),
  payments: z.array(UpdatePaymentSchema).optional(),
  location: z.string().nullable().optional(),
});

export const UpdateDailyActivityInputSchema = z.object({
  id: z.string(),
  body: z.string().optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().nullable().optional(),
});

// ---- Project ----
export const CreateProjectInputSchema = z.object({
  title: z.string().min(1),
  body: z.string().optional(),
  parentId: z.string().optional(),
});

export const UpdateProjectInputSchema = z.object({
  id: z.string(),
  title: z.string().min(1).optional(),
  body: z.string().optional(),
  parentId: z.string().nullable().optional(),
});

// ---- List / Filter ----
export const RecordListInputSchema = z.object({
  types: z.array(RecordTypeSchema).optional(),
  excludeTypes: z.array(RecordTypeSchema).optional(),
  tagIds: z.array(z.string()).optional(),
  excludeTagIds: z.array(z.string()).optional(),
  tagFilterMode: z.enum(["AND", "OR"]).default("OR"),
  parentId: z.string().nullable().optional(),
  dailyId: z.string().optional(),
  limit: z.number().int().min(1).max(200).default(50),
  offset: z.number().int().min(0).default(0),
});

export const DeleteRecordInputSchema = z.object({
  id: z.string(),
  childrenAction: z.enum(["CASCADE", "ORPHAN"]).default("CASCADE"),
});

// ---- SavedFilter ----
export const FilterConditionSchema = z.object({
  excludeTypes: z.array(RecordTypeSchema).optional(),
  tagIds: z.array(z.string()).optional(),
  excludeTagIds: z.array(z.string()).optional(),
  tagFilterMode: z.enum(["AND", "OR"]).optional(),
  parentId: z.string().nullable().optional(),
});

export const CreateSavedFilterSchema = z.object({
  name: z.string().min(1),
  conditions: FilterConditionSchema,
});

export type CreateActivityInput = z.infer<typeof CreateActivityInputSchema>;
export type UpdateActivityInput = z.infer<typeof UpdateActivityInputSchema>;
export type UpdateDailyActivityInput = z.infer<typeof UpdateDailyActivityInputSchema>;
export type CreateProjectInput = z.infer<typeof CreateProjectInputSchema>;
export type UpdateProjectInput = z.infer<typeof UpdateProjectInputSchema>;
export type RecordListInput = z.infer<typeof RecordListInputSchema>;
export type DeleteRecordInput = z.infer<typeof DeleteRecordInputSchema>;
export type FilterCondition = z.infer<typeof FilterConditionSchema>;
export type CreateSavedFilter = z.infer<typeof CreateSavedFilterSchema>;
