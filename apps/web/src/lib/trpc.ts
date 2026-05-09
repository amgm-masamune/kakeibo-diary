import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "@kakeibo/api";

export const trpc = createTRPCReact<AppRouter>();
