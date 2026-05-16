'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  {
    href: '/daily',
    label: 'デイリー',
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM19 19H5V8H19V19Z"
          fill={active ? '#5C6BC0' : '#9E9E9E'}
        />
        <rect x="7" y="11" width="3" height="2" rx="0.5" fill={active ? '#5C6BC0' : '#9E9E9E'} />
        <rect x="7" y="14" width="3" height="2" rx="0.5" fill={active ? '#5C6BC0' : '#9E9E9E'} />
        <rect x="11" y="11" width="3" height="2" rx="0.5" fill={active ? '#5C6BC0' : '#9E9E9E'} />
        <rect x="11" y="14" width="3" height="2" rx="0.5" fill={active ? '#5C6BC0' : '#9E9E9E'} />
        <rect x="15" y="11" width="2" height="2" rx="0.5" fill={active ? '#5C6BC0' : '#9E9E9E'} />
      </svg>
    ),
  },
  {
    href: '/records',
    label: 'レコード',
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M14 2H6C4.9 2 4 2.9 4 4V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V8L14 2ZM18 20H6V4H13V9H18V20Z"
          fill={active ? '#5C6BC0' : '#9E9E9E'}
        />
        <rect x="8" y="13" width="8" height="1.5" rx="0.75" fill={active ? '#5C6BC0' : '#9E9E9E'} />
        <rect x="8" y="16" width="5" height="1.5" rx="0.75" fill={active ? '#5C6BC0' : '#9E9E9E'} />
      </svg>
    ),
  },
];

export function NavBar() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 flex justify-around items-center h-16"
      style={{
        background: 'rgba(255,255,255,0.96)',
        backdropFilter: 'blur(8px)',
        boxShadow: '0 -1px 0 rgba(0,0,0,0.08), 0 -4px 12px rgba(0,0,0,0.06)',
        maxWidth: 480,
        margin: '0 auto',
      }}
    >
      {NAV_ITEMS.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col items-center gap-0.5 px-6 py-2 transition-opacity active:opacity-60"
          >
            {item.icon(active)}
            <span
              className="text-xs font-medium"
              style={{ color: active ? '#5C6BC0' : '#9E9E9E' }}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
