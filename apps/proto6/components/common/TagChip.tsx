"use client";
import clsx from "clsx";

interface Props {
  name: string;
  color?: string; // hex; if not provided, neutral grey
  size?: "sm" | "md";
  selected?: boolean;
  onClick?: () => void;
}

export function TagChip({ name, color, size = "sm", selected, onClick }: Props) {
  const bg = selected ? (color ?? "#8A8E96") : (color ? `${color}22` : "#E5E7EB");
  const text = selected ? "#fff" : (color ?? "#3F4248");
  const border = selected ? "transparent" : (color ? `${color}66` : "transparent");
  return (
    <span
      onClick={onClick}
      role={onClick ? "button" : undefined}
      style={{ backgroundColor: bg, color: text, borderColor: border }}
      className={clsx(
        "inline-flex select-none items-center gap-1 rounded-pill border",
        size === "sm" ? "px-2.5 py-0.5 text-[12px] font-medium" : "px-3 py-1 text-[13px] font-medium",
        onClick && "cursor-pointer transition-colors"
      )}
    >
      {name}
    </span>
  );
}
