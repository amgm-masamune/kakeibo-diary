'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';

const items = [
  { href: '/', label: '日々', sub: 'デイリー' },
  { href: '/records', label: '帖', sub: 'レコード' },
  { href: '/tags', label: '札', sub: 'タグ' },
];

export function BottomNav() {
  const pathname = usePathname() ?? '/';
  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-20 bg-washi-light/95 backdrop-blur border-t border-sumi/10">
      <div className="grid grid-cols-3">
        {items.map((it) => {
          const active =
            (it.href === '/' && (pathname === '/' || pathname.startsWith('/daily'))) ||
            (it.href !== '/' && pathname.startsWith(it.href));
          return (
            <Link
              key={it.href}
              href={it.href}
              className="py-2.5 flex flex-col items-center gap-0.5 relative"
            >
              <span
                className={clsx(
                  'font-display text-[1.1rem] leading-none',
                  active ? 'text-sumi' : 'text-sumi-faint',
                )}
              >
                {it.label}
              </span>
              <span
                className={clsx(
                  'text-[0.55rem] tracking-wider2 font-display',
                  active ? 'text-shu-deep' : 'text-sumi-faint',
                )}
              >
                {it.sub}
              </span>
              {active && (
                <span className="absolute -top-px left-1/3 right-1/3 h-[2px] bg-shu" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
