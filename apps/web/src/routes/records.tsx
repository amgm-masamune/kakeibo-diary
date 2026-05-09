import { createFileRoute, Outlet } from "@tanstack/react-router";

// Layout route for /records/* - just renders children
export const Route = createFileRoute("/records")({
  component: () => <Outlet />,
});
