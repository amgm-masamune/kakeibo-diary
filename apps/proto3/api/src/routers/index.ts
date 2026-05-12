import { router } from "../trpc";
import { dailyRouter } from "./daily";
import { recordRouter } from "./record";
import { tagRouter } from "./tag";
import { paymentRouter } from "./payment";
import { filterRouter } from "./filter";

export const appRouter = router({
  daily: dailyRouter,
  record: recordRouter,
  tag: tagRouter,
  payment: paymentRouter,
  filter: filterRouter,
});

export type AppRouter = typeof appRouter;
