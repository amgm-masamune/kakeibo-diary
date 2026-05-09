import { router } from "../trpc";
import { recordRouter } from "./record";
import { dailyRouter } from "./daily";
import { tagRouter } from "./tag";
import { filterRouter } from "./filter";

export const appRouter = router({
  record: recordRouter,
  daily: dailyRouter,
  tag: tagRouter,
  filter: filterRouter,
});

export type AppRouter = typeof appRouter;
