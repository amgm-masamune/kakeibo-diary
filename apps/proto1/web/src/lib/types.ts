import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@kakeibo/proto1-api";

type RouterOutputs = inferRouterOutputs<AppRouter>;

export type DailyRecord = NonNullable<RouterOutputs["daily"]["getByDate"]>;
export type RecordItem = RouterOutputs["record"]["get"];
export type RecordListItem = RouterOutputs["record"]["list"]["records"][number];
export type TagItem = RouterOutputs["tag"]["list"][number];
export type PaymentItem = RecordItem["payments"][number];

