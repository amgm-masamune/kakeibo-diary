"use client";
import { useEffect, useState } from "react";
import { seedIfEmpty } from "@/lib/seed";

export function DbInit() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    seedIfEmpty()
      .catch(() => {
        // ignore seed failure — DB still usable, masters will be empty
      })
      .finally(() => setReady(true));
  }, []);
  return ready ? null : null;
}
