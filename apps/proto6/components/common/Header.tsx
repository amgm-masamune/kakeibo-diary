"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";

interface Props {
  title?: string;
  back?: boolean | string;
  right?: React.ReactNode;
  className?: string;
}

export function Header({ title, back, right, className }: Props) {
  const router = useRouter();
  return (
    <header
      className={clsx(
        "glass-header sticky top-0 z-20 flex h-14 items-center gap-2 px-3",
        className
      )}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      {back ? (
        typeof back === "string" ? (
          <Link
            href={back}
            className="flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-accent-50 hover:text-accent-600"
            aria-label="戻る"
          >
            ‹
          </Link>
        ) : (
          <button
            onClick={() => router.back()}
            className="flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-accent-50 hover:text-accent-600"
            aria-label="戻る"
          >
            ‹
          </button>
        )
      ) : (
        <span className="w-9" />
      )}
      <h1 className="flex-1 truncate text-center font-display text-[17px] font-semibold text-text-primary">
        {title}
      </h1>
      <div className="flex w-9 items-center justify-end">{right}</div>
    </header>
  );
}
