import { cn } from "../../lib/utils";

export function Badge({
  children,
  className,
  color,
}: {
  children: React.ReactNode;
  className?: string;
  color?: string | null;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
        !color && "bg-gray-100 text-gray-700",
        className
      )}
      style={color ? { backgroundColor: color + "33", color } : undefined}
    >
      {children}
    </span>
  );
}
