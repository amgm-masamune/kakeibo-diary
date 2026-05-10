import { createFileRoute } from "@tanstack/react-router";
import { RecordCreatePage } from "@/components/records/RecordCreatePage";

export const Route = createFileRoute("/records/new")({
  component: RecordCreatePage,
});
