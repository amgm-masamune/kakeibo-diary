import * as React from "react";
import { cn } from "../../lib/utils";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  children,
  className,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 mx-auto flex max-w-md flex-col items-stretch justify-end">
      <div
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
        aria-hidden
      />
      <div
        className={cn(
          "relative max-h-[80vh] overflow-y-auto rounded-t-2xl bg-white shadow-xl",
          "animate-[slideUp_180ms_ease]",
          className,
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-center bg-white py-2">
          <span className="block h-1 w-10 rounded-full bg-slate-300" />
        </div>
        <div className="px-4 pb-6">{children}</div>
      </div>
    </div>
  );
};
