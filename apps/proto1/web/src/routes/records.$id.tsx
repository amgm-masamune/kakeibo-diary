import { createFileRoute } from "@tanstack/react-router";
import { RecordDetailPage } from "@/components/records/RecordDetailPage";

export const Route = createFileRoute("/records/$id")({
  component: RecordDetailPage,
});
