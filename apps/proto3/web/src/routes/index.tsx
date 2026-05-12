import { createFileRoute, redirect } from "@tanstack/react-router";
import { formatYMD, today } from "../lib/utils";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/daily/$date", params: { date: formatYMD(today()) } });
  },
});
