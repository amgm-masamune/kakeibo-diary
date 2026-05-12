import { prisma } from "@kakeibo/proto1-db";

export const createContext = () => ({
  prisma,
});

export type Context = ReturnType<typeof createContext>;
