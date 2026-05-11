import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { RootLayout } from "./components/RootLayout";
import { DailyPage } from "./pages/DailyPage";
import { RecordsLayout } from "./pages/RecordsLayout";
import { RecordsListPage } from "./pages/RecordsListPage";
import { RecordDetailPage } from "./pages/RecordDetailPage";
import { RecordEditPage } from "./pages/RecordEditPage";
import { PaymentsPage } from "./pages/PaymentsPage";
import { SettingsLayout } from "./pages/SettingsLayout";
import { SettingsIndexPage } from "./pages/SettingsIndexPage";
import { TagSettingsPage } from "./pages/TagSettingsPage";
import { CategorySettingsPage } from "./pages/CategorySettingsPage";
import { todayParam } from "./lib/utils";

const rootRoute = createRootRoute({ component: RootLayout });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => { throw redirect({ to: "/daily/$date", params: { date: todayParam() } }); },
});

const dailyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/daily/$date",
  component: DailyPage,
});

const recordsLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/records",
  component: RecordsLayout,
});

const recordsIndexRoute = createRoute({
  getParentRoute: () => recordsLayoutRoute,
  path: "/",
  component: RecordsListPage,
});

const recordsNewRoute = createRoute({
  getParentRoute: () => recordsLayoutRoute,
  path: "/new",
  component: () => <RecordEditPage mode="create" />,
});

const recordDetailRoute = createRoute({
  getParentRoute: () => recordsLayoutRoute,
  path: "/$id",
  component: RecordDetailPage,
});

const recordEditRoute = createRoute({
  getParentRoute: () => recordsLayoutRoute,
  path: "/$id/edit",
  component: () => <RecordEditPage mode="edit" />,
});

const paymentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/payments",
  component: PaymentsPage,
});

const settingsLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsLayout,
});

const settingsIndexRoute = createRoute({
  getParentRoute: () => settingsLayoutRoute,
  path: "/",
  component: SettingsIndexPage,
});

const settingsTagsRoute = createRoute({
  getParentRoute: () => settingsLayoutRoute,
  path: "/tags",
  component: TagSettingsPage,
});

const settingsCategoriesRoute = createRoute({
  getParentRoute: () => settingsLayoutRoute,
  path: "/categories",
  component: CategorySettingsPage,
});

export const routeTree = rootRoute.addChildren([
  indexRoute,
  dailyRoute,
  recordsLayoutRoute.addChildren([
    recordsIndexRoute,
    recordsNewRoute,
    recordDetailRoute,
    recordEditRoute,
  ]),
  paymentsRoute,
  settingsLayoutRoute.addChildren([
    settingsIndexRoute,
    settingsTagsRoute,
    settingsCategoriesRoute,
  ]),
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
