import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@kakeibo/proto2-api";

type RouterOutput = inferRouterOutputs<AppRouter>;

export type DailyRecord = NonNullable<RouterOutput["daily"]["getByDate"]>;
export type TimelineActivity = RouterOutput["daily"]["getTimeline"][number];
export type RecordItem = RouterOutput["record"]["getById"];
export type RecordListItem = RouterOutput["record"]["list"]["records"][number];
export type TagItem = RouterOutput["tag"]["list"][number];
export type PaymentCategoryItem = RouterOutput["paymentCategory"]["list"][number];
export type PaymentItem = RecordItem["payments"][number];
