'use client';

import { Tag } from '@/lib/types';

interface Props {
  tag: Tag;
  small?: boolean;
}

export function TagBadge({ tag, small = false }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded-full font-medium leading-none ${small ? 'px-2 py-1 text-xs' : 'px-2.5 py-1 text-xs'}`}
      style={{
        backgroundColor: tag.bgColor,
        color: tag.color,
        border: `1px solid ${tag.color}50`,
      }}
    >
      {tag.name}
    </span>
  );
}
