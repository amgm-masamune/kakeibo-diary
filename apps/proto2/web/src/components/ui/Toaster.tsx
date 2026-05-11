import { useEffect, useState } from "react";
import * as Toast from "@radix-ui/react-toast";
import { X } from "lucide-react";

type ToastItem = { id: string; title: string; variant?: "default" | "destructive" };
const listeners: ((toast: ToastItem) => void)[] = [];

export function toast(title: string, variant?: "default" | "destructive") {
  const item: ToastItem = { id: Math.random().toString(), title, variant };
  listeners.forEach((l) => l(item));
}

export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const handler = (t: ToastItem) => {
      setToasts((prev) => [...prev, t]);
      setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== t.id)), 3000);
    };
    listeners.push(handler);
    return () => { listeners.splice(listeners.indexOf(handler), 1); };
  }, []);

  return (
    <Toast.Provider>
      {toasts.map((t) => (
        <Toast.Root
          key={t.id}
          open={true}
          className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-md px-4 py-2 text-sm shadow-lg ${
            t.variant === "destructive" ? "bg-red-600 text-white" : "bg-gray-900 text-white"
          }`}
        >
          <Toast.Title>{t.title}</Toast.Title>
          <Toast.Close>
            <X size={14} />
          </Toast.Close>
        </Toast.Root>
      ))}
      <Toast.Viewport />
    </Toast.Provider>
  );
}
