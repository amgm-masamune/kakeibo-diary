import { z } from "zod";

export const RecordType = {
  PROJECT: "PROJECT",
  ACTIVITY: "ACTIVITY",
  DAILY_ACTIVITY: "DAILY_ACTIVITY",
  MONTHLY_ACTIVITY: "MONTHLY_ACTIVITY",
  YEARLY_ACTIVITY: "YEARLY_ACTIVITY",
} as const;
export type RecordType = (typeof RecordType)[keyof typeof RecordType];

export const recordTypeSchema = z.enum([
  RecordType.PROJECT,
  RecordType.ACTIVITY,
  RecordType.DAILY_ACTIVITY,
  RecordType.MONTHLY_ACTIVITY,
  RecordType.YEARLY_ACTIVITY,
]);

export const isActivityType = (t: RecordType): boolean =>
  t === RecordType.ACTIVITY ||
  t === RecordType.DAILY_ACTIVITY ||
  t === RecordType.MONTHLY_ACTIVITY ||
  t === RecordType.YEARLY_ACTIVITY;

export const recordTitleSchema = z
  .string()
  .trim()
  .min(1, "タイトルを入力してください")
  .max(200, "タイトルは200文字以内で入力してください");

export const createRecordInputSchema = z
  .object({
    type: recordTypeSchema,
    title: recordTitleSchema,
    body: z.string().optional().nullable(),
    parentId: z.string().optional().nullable(),
    isPrimary: z.boolean().optional(),
    startAt: z.string().datetime().optional().nullable(),
    endAt: z.string().datetime().optional().nullable(),
    tagIds: z.array(z.string()).optional(),
  })
  .refine(
    (v) =>
      v.type === RecordType.PROJECT ? !v.startAt && !v.endAt : !!v.startAt,
    {
      message: "アクティビティ系は開始時刻が必須、プロジェクトは時刻を持てません",
      path: ["startAt"],
    },
  )
  .refine(
    (v) =>
      !v.startAt ||
      !v.endAt ||
      new Date(v.endAt).getTime() >= new Date(v.startAt).getTime(),
    {
      message: "終了時刻は開始時刻以降である必要があります",
      path: ["endAt"],
    },
  );

export type CreateRecordInput = z.infer<typeof createRecordInputSchema>;

export const updateRecordInputSchema = z.object({
  id: z.string(),
  title: recordTitleSchema.optional(),
  body: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
  isPrimary: z.boolean().optional(),
  startAt: z.string().datetime().optional().nullable(),
  endAt: z.string().datetime().optional().nullable(),
  tagIds: z.array(z.string()).optional(),
});
export type UpdateRecordInput = z.infer<typeof updateRecordInputSchema>;
