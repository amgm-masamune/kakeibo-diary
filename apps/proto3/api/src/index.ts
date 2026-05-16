import { serve } from "@hono/node-server";
import { trpcServer } from "@hono/trpc-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { createContext } from "./context";
import { appRouter } from "./routers";

const app = new Hono();

app.use("*", logger());
app.use(
  "*",
  cors({
    origin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
    credentials: true,
  }),
);

app.get("/", (c) => c.json({ ok: true, service: "kakeibo-diary-proto3-api" }));

app.use(
  "/trpc/*",
  trpcServer({
    router: appRouter,
    createContext,
  }),
);

const port = Number(process.env.PORT ?? 3000);
console.log(`[proto3-api] listening on http://localhost:${port}`);
serve({ fetch: app.fetch, port });

export type AppRouter = typeof appRouter;
