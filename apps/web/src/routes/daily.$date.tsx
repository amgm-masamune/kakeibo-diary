import { createFileRoute } from "@tanstack/react-router";
import { DailyPage } from "@/components/daily/DailyPage";

export const Route = createFileRoute("/daily/$date")({
  component: DailyPage,
});
