// Lightweight stand-ins for next/link and next/navigation so Storybook can
// render components that import them without pulling in the full Next.js build.

import * as React from "react";

export const Link = React.forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }>(
  ({ href, ...rest }, ref) => <a ref={ref} href={href} {...rest} />,
);
Link.displayName = "MockLink";

export default Link;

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
