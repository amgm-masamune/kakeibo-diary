import { z } from "zod";

export const SYSTEM_TAGS = {
  DAILY: "デイリー",
  SLEEP: "睡眠",
  PAYMENT: "支払い",
  MEAL: "食事",
  TRAVEL: "移動",
} as const;

export const TagSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  isSystemDefined: z.boolean(),
  isDeletable: z.boolean(),
  color: z.string().nullable().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateTagSchema = z.object({
  name: z.string().min(1, "タグ名は必須です"),
  color: z.string().optional(),
});

export type Tag = z.infer<typeof TagSchema>;
export type CreateTag = z.infer<typeof CreateTagSchema>;
