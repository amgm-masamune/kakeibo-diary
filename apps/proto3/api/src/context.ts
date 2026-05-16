import { prisma } from "@kakeibo/proto3-db";

export const createContext = () => ({
  prisma,
});

export type Context = ReturnType<typeof createContext>;
