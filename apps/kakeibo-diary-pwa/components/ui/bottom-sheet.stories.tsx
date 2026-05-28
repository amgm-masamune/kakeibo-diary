"use client";

import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BottomSheet } from "./bottom-sheet";

const meta = {
  title: "UI/BottomSheet",
  component: BottomSheet,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof BottomSheet>;

export default meta;

/** タイトルありの BottomSheet（開いた状態）。 */
export const WithTitle: StoryObj = {
  name: "タイトルあり",
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <div className="sb-phone h-screen bg-surface-sunken flex items-center justify-center">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-4 py-2 bg-accent-500 text-text-on-accent rounded-md text-body-sm"
        >
          BottomSheet を開く
        </button>
        <BottomSheet
          open={open}
          onClose={() => setOpen(false)}
          title="アクティビティ詳細"
        >
          <div className="p-4 flex flex-col gap-3">
            <p className="text-body-md text-text-primary">ここにコンテンツが入ります。</p>
            <p className="text-body-sm text-text-secondary">Lorem ipsum dolor sit amet.</p>
          </div>
        </BottomSheet>
      </div>
    );
  },
};

/** タイトルなしの BottomSheet（閉じるボタンのみ）。 */
export const WithoutTitle: StoryObj = {
  name: "タイトルなし",
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <div className="sb-phone h-screen bg-surface-sunken flex items-center justify-center">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-4 py-2 bg-accent-500 text-text-on-accent rounded-md text-body-sm"
        >
          BottomSheet を開く
        </button>
        <BottomSheet open={open} onClose={() => setOpen(false)}>
          <div className="p-4 flex flex-col gap-3">
            <p className="text-body-md text-text-primary">タイトルなしバージョン。</p>
          </div>
        </BottomSheet>
      </div>
    );
  },
};

/** 閉じた状態の BottomSheet（オーバーレイ非表示）。 */
export const Closed: StoryObj = {
  name: "閉じた状態",
  render: () => (
    <div className="sb-phone h-screen bg-surface-sunken flex items-center justify-center">
      <BottomSheet open={false} onClose={() => undefined} title="閉じた状態">
        <div className="p-4">
          <p className="text-body-md text-text-primary">このコンテンツは見えない。</p>
        </div>
      </BottomSheet>
      <p className="text-body-sm text-text-secondary">（BottomSheetは非表示）</p>
    </div>
  ),
};
