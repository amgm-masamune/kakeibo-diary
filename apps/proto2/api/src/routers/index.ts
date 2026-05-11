import { router } from "../trpc.js";
import { recordRouter } from "./record.js";
import { tagRouter } from "./tag.js";
import { dailyRouter } from "./daily.js";
import { paymentRouter } from "./payment.js";
import { paymentCategoryRouter } from "./paymentCategory.js";
import { filterRouter } from "./filter.js";

export const appRouter = router({
  record: recordRouter,
  tag: tagRouter,
  daily: dailyRouter,
  payment: paymentRouter,
  paymentCategory: paymentCategoryRouter,
  filter: filterRouter,
});

export type AppRouter = typeof appRouter;
