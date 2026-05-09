import { createFileRoute } from "@tanstack/react-router";
import { RecordListPage } from "@/components/records/RecordListPage";

export const Route = createFileRoute("/records/")({
  component: RecordListPage,
});
