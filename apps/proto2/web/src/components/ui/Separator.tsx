import * as SeparatorPrimitive from "@radix-ui/react-separator";
import { cn } from "../../lib/utils";

export function Separator({ className }: { className?: string }) {
  return (
    <SeparatorPrimitive.Root
      className={cn("shrink-0 bg-gray-200 h-px w-full", className)}
    />
  );
}
