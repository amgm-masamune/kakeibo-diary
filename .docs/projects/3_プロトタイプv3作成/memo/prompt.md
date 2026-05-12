要件メモを具体化し、システムの要件として定義して `.docs/projects/${project_name}/requirements.md` に作成して。

その要件定義から、システムを作成するための基本設計を作成して。
基本設計は以下それぞれ個別のファイルに作成して。
- ドメインモデル
- 各画面設計（画面要素・各アクションの概要）
- その他、必要な設計（※プロトタイプなのでAPI設計等は不要）

その後、プロジェクト全体の README.md 等を参照し、プロトタイプv1を実装して。

実際にアプリを起動し、エラーがあれば解消して。

技術スタック：TypeScriptフルスタック
- フロントエンド：React + Vite + Tailwind CSS + tRPC
- バックエンド：Docker Compose + Node.js + Hono + Drizzle + PostgreSQL + tRPC
