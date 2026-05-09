import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, X, FileText, Folder, Tag } from "lucide-react";
import { cn } from "@/lib/utils";

interface FABProps {
  onCreateNew: () => void;
  onCreateWithParent: (parentId: string) => void;
  onCreateWithTags: (tagIds: string[]) => void;
}

export function FAB({ onCreateNew, onCreateWithParent, onCreateWithTags }: FABProps) {
  const [open, setOpen] = useState(false);

  const options = [
    { label: "新規作成", icon: FileText, action: () => { onCreateNew(); setOpen(false); } },
    { label: "タグから作成", icon: Tag, action: () => { onCreateWithTags([]); setOpen(false); } },
    { label: "親レコードから作成", icon: Folder, action: () => { /* TODO: show parent picker */ setOpen(false); } },
  ];

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="fixed bottom-20 right-4 z-50 flex flex-col items-end gap-2">
        {/* Options (shown when open) */}
        {open && (
          <div className="flex flex-col items-end gap-2 mb-2">
            {options.map((opt) => (
              <button
                key={opt.label}
                className="flex items-center gap-2 bg-background border rounded-full pl-4 pr-3 py-2 shadow-md text-sm font-medium hover:bg-accent transition-colors"
                onClick={opt.action}
              >
                {opt.label}
                <opt.icon className="h-4 w-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        )}

        {/* FAB button */}
        <Button
          size="icon"
          className={cn(
            "h-14 w-14 rounded-full shadow-lg transition-transform",
            open && "rotate-45",
          )}
          onClick={() => setOpen(!open)}
          aria-label={open ? "閉じる" : "新規作成"}
        >
          {open ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
        </Button>
      </div>
    </>
  );
}
