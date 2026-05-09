import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";

export type Context = {
  req: Request;
};

export function createContext({ req }: FetchCreateContextFnOptions): Context {
  return { req };
}
