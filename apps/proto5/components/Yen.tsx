export function Yen({
  amount,
  size = 'md',
  className = '',
}: {
  amount: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeCls =
    size === 'sm' ? 'text-[0.72rem]' : size === 'lg' ? 'text-base' : 'text-[0.82rem]';
  return (
    <span className={`inline-flex items-baseline font-num tabular-nums tracking-tight ${sizeCls} ${className}`}>
      <span className="font-display mr-[0.08em] text-[0.85em] opacity-80">¥</span>
      <span>{amount.toLocaleString('ja-JP')}</span>
    </span>
  );
}
