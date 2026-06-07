import type React from "react";
import { Provider } from "jotai";
import { useHydrateAtoms } from "jotai/utils";
import type { WritableAtom } from "jotai";
import { render } from "@testing-library/react";
import { focusedDateAtom } from "@/state/ui";
import { todayYmd } from "@/lib/formatters";

type AtomInitialValue = readonly [WritableAtom<unknown, unknown[], unknown>, unknown];

interface HydrateAtomsProps {
  initialValues: AtomInitialValue[];
  children: React.ReactNode;
}

function HydrateAtoms({ initialValues, children }: HydrateAtomsProps): React.ReactElement {
  useHydrateAtoms(initialValues);
  return <>{children}</>;
}

/**
 * Jotai の初期値を注入してレンダリングする。
 * focusedDateAtom はデフォルトで呼び出し時点の todayYmd() に設定される。
 * これにより vi.setSystemTime でフェイクタイマーを設定したテストでも正しい日付が使われる。
 */
export function renderWithProviders(
  ui: React.ReactElement,
  options?: {
    initialValues?: AtomInitialValue[];
  },
) {
  // focusedDateAtom のデフォルト値を renderWithProviders 呼び出し時に評価する
  // （state/ui.ts のモジュール初期化時ではなく）
  const hasFocusedDate = options?.initialValues?.some(([atom]) => atom === focusedDateAtom) ?? false;
  const defaultFocusedDate: AtomInitialValue = [focusedDateAtom as never, todayYmd()];
  const initialValues: AtomInitialValue[] = [
    ...(hasFocusedDate ? [] : [defaultFocusedDate]),
    ...(options?.initialValues ?? []),
  ];

  return render(
    <Provider>
      <HydrateAtoms initialValues={initialValues}>{ui}</HydrateAtoms>
    </Provider>,
  );
}
