// next/link の軽量スタブ。Vitest でこのモジュールを import するコンポーネントを
// レンダリングするために使用する。next/navigation とは別ファイルに分離して
// vi.mock("next/link") が想定外のエクスポートを要求しないようにする。

import * as React from "react";

export const Link = React.forwardRef<
  HTMLAnchorElement,
  React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }
>(({ href, ...rest }, ref) => <a ref={ref} href={href} {...rest} />);
Link.displayName = "MockLink";

export default Link;
