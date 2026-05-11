import { z } from "zod";

export const SYSTEM_TAG_NAMES = {
  DAILY: "デイリー",
  SLEEP: "睡眠",
  PAYMENT: "支払い",
  FOOD: "食事",
  MOVE: "移動",
} as const;

export const TagSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string().nullable(),
  isSystemDefined: z.boolean(),
  isDeletable: z.boolean(),
});

export const CreateTagSchema = z.object({
  name: z.string().min(1),
  color: z.string().optional(),
});

export const UpdateTagSchema = z.object({
  id: z.string(),
  name: z.string().min(1).optional(),
  color: z.string().nullable().optional(),
});

export type Tag = z.infer<typeof TagSchema>;
export type CreateTag = z.infer<typeof CreateTagSchema>;
export type UpdateTag = z.infer<typeof UpdateTagSchema>;
