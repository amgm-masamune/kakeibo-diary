// next/navigation の軽量スタブ。Next.js 全体をビルドせずに
// これを import するコンポーネントを Vitest / Storybook でレンダリングするために使用する。

export function useRouter() {
  return {
    push: (url: string) => console.log("[mock-router] push", url),
    replace: (url: string) => console.log("[mock-router] replace", url),
    back: () => console.log("[mock-router] back"),
    forward: () => console.log("[mock-router] forward"),
    refresh: () => console.log("[mock-router] refresh"),
    prefetch: () => Promise.resolve(),
  };
}

export function usePathname() {
  return "/";
}

export function useSearchParams() {
  return new URLSearchParams();
}

export function useParams() {
  return {} as Record<string, string>;
}
