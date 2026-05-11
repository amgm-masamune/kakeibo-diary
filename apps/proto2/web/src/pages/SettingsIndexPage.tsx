import { Link } from "@tanstack/react-router";
import { ChevronRight, Tag, CreditCard } from "lucide-react";

export function SettingsIndexPage() {
  return (
    <div className="min-h-full">
      <div className="sticky top-0 bg-white border-b z-10 px-4 py-3">
        <h1 className="text-lg font-semibold">設定</h1>
      </div>
      <div className="divide-y">
        <Link to="/settings/tags" className="flex items-center justify-between px-4 py-4 hover:bg-gray-50">
          <div className="flex items-center gap-3">
            <Tag size={20} className="text-blue-600" />
            <span className="text-sm font-medium">タグ管理</span>
          </div>
          <ChevronRight size={16} className="text-gray-400" />
        </Link>
        <Link to="/settings/categories" className="flex items-center justify-between px-4 py-4 hover:bg-gray-50">
          <div className="flex items-center gap-3">
            <CreditCard size={20} className="text-blue-600" />
            <span className="text-sm font-medium">支払いカテゴリ管理</span>
          </div>
          <ChevronRight size={16} className="text-gray-400" />
        </Link>
      </div>
    </div>
  );
}
