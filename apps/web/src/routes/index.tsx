import { createFileRoute, redirect } from "@tanstack/react-router";
import { todayParam } from "@/lib/utils";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/daily/$date", params: { date: todayParam() } });
  },
  component: () => null,
});
