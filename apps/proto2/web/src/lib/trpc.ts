import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "@kakeibo/proto2-api";
import type { inferRouterOutputs } from "@trpc/server";

export const trpc = createTRPCReact<AppRouter>();
export type RouterOutputs = inferRouterOutputs<AppRouter>;
