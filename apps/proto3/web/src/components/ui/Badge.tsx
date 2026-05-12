import * as React from "react";
import { cn } from "../../lib/utils";

export const Badge: React.FC<
  Omit<React.HTMLAttributes<HTMLSpanElement>, "color"> & { color?: string | null }
> = ({ className, style, color, ...props }) => (
  <span
    className={cn(
      "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium",
      "border-slate-300 bg-slate-50 text-slate-700",
      className,
    )}
    style={
      color
        ? { backgroundColor: `${color}1A`, borderColor: color, color }
        : style
    }
    {...props}
  />
);
