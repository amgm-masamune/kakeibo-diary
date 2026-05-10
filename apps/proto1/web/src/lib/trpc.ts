import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "@kakeibo/proto1-api";

export const trpc = createTRPCReact<AppRouter>();

