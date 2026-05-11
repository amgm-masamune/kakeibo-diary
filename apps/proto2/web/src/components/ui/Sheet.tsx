import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";

export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;
export const SheetClose = Dialog.Close;

export function SheetContent({
  children,
  className,
  side = "bottom",
}: {
  children: React.ReactNode;
  className?: string;
  side?: "bottom" | "right";
}) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 bg-black/40 z-40" />
      <Dialog.Content
        className={cn(
          "fixed z-50 bg-white shadow-lg",
          side === "bottom"
            ? "bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg rounded-t-xl max-h-[85vh] overflow-auto"
            : "right-0 top-0 h-full w-80",
          className
        )}
      >
        {children}
        <Dialog.Close className="absolute right-3 top-3 rounded-sm opacity-70 hover:opacity-100">
          <X size={16} />
        </Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  );
}

export function SheetHeader({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-1.5 p-4 pb-2">{children}</div>;
}

export function SheetTitle({ children }: { children: React.ReactNode }) {
  return <Dialog.Title className="text-base font-semibold">{children}</Dialog.Title>;
}
