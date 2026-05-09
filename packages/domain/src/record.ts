import { z } from "zod";
import { CreatePaymentSchema } from "./payment";

export const RecordTypeSchema = z.enum(["ACTIVITY", "DAILY_ACTIVITY", "PROJECT"]);
export type RecordType = z.infer<typeof RecordTypeSchema>;

// ------- List / Query input -------

export const RecordListInputSchema = z.object({
  type: RecordTypeSchema.optional(),
  tagIds: z.array(z.string()).optional(),
  tagMode: z.enum(["AND", "OR"]).default("OR"),
  parentId: z.string().nullable().optional(),
  dailyId: z.string().optional(),
  excludeTypes: z.array(RecordTypeSchema).optional(),
  excludeTagNames: z.array(z.string()).optional(),
  limit: z.number().int().positive().max(200).default(50),
  cursor: z.string().optional(),
});
export type RecordListInput = z.infer<typeof RecordListInputSchema>;

// ------- Activity -------

export const CreateActivityInputSchema = z.object({
  title: z.string().min(1, "タイトルは必須です"),
  body: z.string().optional(),
  parentId: z.string().optional(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime().optional(),
  dailyId: z.string().min(1, "デイリーアクティビティは必須です"),
  tagIds: z.array(z.string()).optional(),
  payments: z.array(CreatePaymentSchema).optional(),
});
export type CreateActivityInput = z.infer<typeof CreateActivityInputSchema>;

export const UpdateActivityInputSchema = z.object({
  id: z.string(),
  title: z.string().min(1).optional(),
  body: z.string().optional(),
  parentId: z.string().nullable().optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().nullable().optional(),
  dailyId: z.string().optional(),
  tagIds: z.array(z.string()).optional(),
  payments: z.array(CreatePaymentSchema).optional(),
});
export type UpdateActivityInput = z.infer<typeof UpdateActivityInputSchema>;

// ------- DailyActivity -------

export const UpdateDailyActivityInputSchema = z.object({
  id: z.string(),
  title: z.string().min(1).optional(),
  body: z.string().optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().nullable().optional(),
});
export type UpdateDailyActivityInput = z.infer<typeof UpdateDailyActivityInputSchema>;

// ------- Project -------

export const CreateProjectInputSchema = z.object({
  title: z.string().min(1, "タイトルは必須です"),
  body: z.string().optional(),
  parentId: z.string().optional(),
});
export type CreateProjectInput = z.infer<typeof CreateProjectInputSchema>;

export const UpdateProjectInputSchema = z.object({
  id: z.string(),
  title: z.string().min(1).optional(),
  body: z.string().optional(),
  parentId: z.string().nullable().optional(),
});
export type UpdateProjectInput = z.infer<typeof UpdateProjectInputSchema>;

// ------- Saved Filter -------

export const FilterConditionSchema = z.object({
  tagIds: z.array(z.string()).optional(),
  tagMode: z.enum(["AND", "OR"]).optional(),
  parentId: z.string().nullable().optional(),
  types: z.array(RecordTypeSchema).optional(),
});
export type FilterCondition = z.infer<typeof FilterConditionSchema>;

export const CreateSavedFilterInputSchema = z.object({
  name: z.string().min(1, "フィルタ名は必須です"),
  conditions: FilterConditionSchema,
});
export type CreateSavedFilterInput = z.infer<typeof CreateSavedFilterInputSchema>;
