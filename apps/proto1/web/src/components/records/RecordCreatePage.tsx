import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import { toast } from "@/hooks/use-toast";

export function RecordCreatePage() {
  const navigate = useNavigate();
  const [type, setType] = useState<"ACTIVITY" | "PROJECT">("PROJECT");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const createProject = trpc.record.createProject.useMutation({
    onSuccess: (data) => {
      toast({ title: "プロジェクトを作成しました" });
      navigate({ to: "/records/$id", params: { id: data.id } });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (type === "PROJECT") {
      createProject.mutate({ title: title.trim(), body: body || undefined });
    }
  };

  return (
    <div className="flex flex-col">
      <div className="sticky top-0 bg-background border-b z-10">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate({ to: "/records" })}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="flex-1 text-lg font-semibold">新規レコード</h1>
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={!title.trim() || createProject.isPending}
          >
            作成
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {/* Type selector */}
        <div className="flex gap-2">
          {(["PROJECT", "ACTIVITY"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`flex-1 py-2 rounded-md text-sm font-medium border transition-colors ${
                type === t
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background border-input text-foreground hover:bg-accent"
              }`}
            >
              {t === "PROJECT" ? "プロジェクト" : "アクティビティ"}
            </button>
          ))}
        </div>

        {type === "ACTIVITY" && (
          <p className="text-xs text-muted-foreground">
            アクティビティはデイリー画面から作成することを推奨します。
          </p>
        )}

        <div className="space-y-2">
          <Label htmlFor="title">タイトル *</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="プロジェクト名を入力"
            autoFocus
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="body">本文</Label>
          <Textarea
            id="body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="詳細を入力（Markdown対応）"
            rows={5}
          />
        </div>
      </form>
    </div>
  );
}
