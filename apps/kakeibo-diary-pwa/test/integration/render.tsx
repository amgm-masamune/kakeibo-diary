import type React from "react";
import { Provider } from "jotai";
import { useHydrateAtoms } from "jotai/utils";
import type { WritableAtom } from "jotai";
import { render } from "@testing-library/react";

type AtomInitialValue = readonly [WritableAtom<unknown, unknown[], unknown>, unknown];

interface HydrateAtomsProps {
  initialValues?: AtomInitialValue[];
  children: React.ReactNode;
}

function HydrateAtoms({ initialValues, children }: HydrateAtomsProps): React.ReactElement {
  useHydrateAtoms(initialValues ?? []);
  return <>{children}</>;
}

/** Jotai の初期値を注入してレンダリングする。 */
export function renderWithProviders(
  ui: React.ReactElement,
  options?: {
    initialValues?: AtomInitialValue[];
  },
) {
  return render(
    <Provider>
      <HydrateAtoms initialValues={options?.initialValues}>{ui}</HydrateAtoms>
    </Provider>,
  );
}
