import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Calendar, buildMonthCells, buildWeekCells } from "./Calendar";

const meta: Meta<typeof Calendar> = {
  title: "Daily/Calendar",
  component: Calendar,
  parameters: { layout: "fullscreen" },
  decorators: [(S) => <div className="sb-phone"><S/></div>],
};
export default meta;
type Story = StoryObj<typeof Calendar>;

const dotsForDay = (date: string): string[] => {
  const d = parseInt(date.slice(-2), 10);
  if (d === 1) return ["#E07A5F", "#4FA08A", "#5681C2"];
  if ([4, 7, 11, 14, 18, 21, 25, 28].includes(d)) return ["#4FA08A", "#E0A12F"];
  if (d % 5 === 0) return ["#5681C2"];
  if (d % 3 === 0) return ["#4FA08A"];
  return [];
};

export const Week: Story = {
  render: () => {
    const Demo = () => {
      const [mode, setMode] = useState<"week" | "month">("week");
      const [selected, setSelected] = useState("2026-05-01");
      const cells = mode === "month"
        ? buildMonthCells("2026-05-01", "2026-05-01", dotsForDay)
        : buildWeekCells(selected, "2026-05-01", dotsForDay);
      return (
        <Calendar
          monthAnchor="2026-05-01"
          mode={mode}
          onModeChange={setMode}
          cells={cells}
          selectedDate={selected}
          onSelectDate={setSelected}
        />
      );
    };
    return <Demo />;
  },
};

export const Month: Story = {
  render: () => {
    const Demo = () => {
      const [mode, setMode] = useState<"week" | "month">("month");
      const [selected, setSelected] = useState("2026-05-01");
      const cells = mode === "month"
        ? buildMonthCells("2026-05-01", "2026-05-01", dotsForDay)
        : buildWeekCells(selected, "2026-05-01", dotsForDay);
      return (
        <Calendar
          monthAnchor="2026-05-01"
          mode={mode}
          onModeChange={setMode}
          cells={cells}
          selectedDate={selected}
          onSelectDate={setSelected}
        />
      );
    };
    return <Demo />;
  },
};
