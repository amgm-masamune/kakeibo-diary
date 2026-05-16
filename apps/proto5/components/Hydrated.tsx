'use client';

import { useEffect, useState } from 'react';

/** SSR と localStorage の不一致を避けるためのゲート */
export function Hydrated({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return <>{fallback}</>;
  return <>{children}</>;
}
