import "dotenv/config";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { trpcServer } from "@hono/trpc-server";
import { appRouter } from "./router/index";
import { createContext } from "./context";

const app = new Hono();

app.use(
  "*",
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(
  "/trpc/*",
  trpcServer({
    router: appRouter,
    createContext: (_opts, c) => createContext({ req: c.req.raw, resHeaders: new Headers() }),
  }),
);

app.get("/health", (c) => c.json({ ok: true, timestamp: new Date().toISOString() }));

const port = parseInt(process.env.PORT ?? "3000", 10);
console.log(`API server listening on http://localhost:${port}`);

serve({ fetch: app.fetch, port });
