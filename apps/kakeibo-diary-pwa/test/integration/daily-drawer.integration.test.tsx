import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KakeiboDB } from "@/lib/db";
import { setupTestDb, cleanupTestDb } from "@/test/test-db";
import DailyPage from "@/app/page";
import { renderWithProviders } from "./render";
import {
  TEST_DATE,
  buildDaily,
  buildSeparator,
  seedDailyWithSleep,
} from "./fixtures";
import { formatTime } from "@/lib/formatters";
import type { DailyId, SeparatorId } from "@/lib/domain/types";

let testDb: KakeiboDB;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TEST_DATE}T12:00:00.000Z`));
  testDb = await setupTestDb();
});

afterEach(async () => {
  await cleanupTestDb(testDb);
  vi.useRealTimers();
});

describe("DailyDrawer integration", () => {
  it("TC-DDB-07: ドロワー上部に大見出し・開始時刻・終了時刻が表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    // DailySummary の「まだ日記はありません」または日記テキストをクリックしてドロワーを開く
    await userEvent.click(await screen.findByText("起床メモ"));

    expect(await screen.findByLabelText("開始時刻")).toBeInTheDocument();
    expect(screen.getByLabelText("終了時刻")).toBeInTheDocument();
  });

  it("TC-DDB-08: 時刻の下に日記編集（テキストエリア）が表示される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("起床メモ"));

    expect(await screen.findByLabelText("日記")).toBeInTheDocument();
  });

  it("TC-DDB-09: 進行中（終了未設定）の場合、終了が点線プレースホルダで表示される", async () => {
    const sep = buildSeparator({ id: "sep-1" as SeparatorId });
    const daily = buildDaily({
      id: "daily-1" as DailyId,
      startSeparatorId: sep.id,
      endSeparatorId: null,
      displayStartDate: TEST_DATE,
      displayEndDate: TEST_DATE,
      body: null,
    });

    await testDb.separators.add(sep);
    await testDb.dailies.add(daily);

    renderWithProviders(<DailyPage />);

    // 日記がないため「まだ日記はありません」が表示される
    await userEvent.click(await screen.findByText("まだ日記はありません"));

    expect(await screen.findByLabelText("終了時刻（進行中）")).toBeInTheDocument();
    // 終了時刻の入力欄は表示されない
    expect(screen.queryByLabelText("終了時刻")).not.toBeInTheDocument();
  });

  it("TC-DDB-10: ドロワーの開始時刻を編集できる", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("起床メモ"));

    const startInput = await screen.findByLabelText("開始時刻");
    fireEvent.change(startInput, { target: { value: "07:00" } });

    expect(startInput).toHaveValue("07:00");
  });

  it("TC-DDB-11: DailySummary の起床テキストをタップするとデイリードロワーが開く", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    // DailySummary の「起床メモ」をクリック → onOpenDailyDrawer が発火
    // ※TC-NEW-07 の実装でタイムラインにも「起床」ラベルが表示されるため、
    //   重複を避けて日記テキスト（日記本文）をクリックしてドロワーを開く
    await userEvent.click(await screen.findByText("起床メモ"));

    expect(await screen.findByLabelText("日記")).toBeInTheDocument();
  });

  // 回帰: 開始時刻を編集して保存した値が、表示（formatTime）と一致して往復すること。
  // 旧実装は表示=ローカル時刻 / 保存=UTC（setUTCHours）で不整合があり、
  // JST など UTC 以外のタイムゾーンでは入力値が書き換わって保存されていた。
  it("回帰: 開始時刻を編集すると入力値どおりに保存される（タイムゾーンずれなし）", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("起床メモ"));

    const startInput = await screen.findByLabelText("開始時刻");
    fireEvent.change(startInput, { target: { value: "07:00" } });

    // DB に保存された開始境界（Separator）を、表示と同じ formatTime で読み戻して一致を確認
    await waitFor(async () => {
      const sep = await testDb.separators.get("sep-start");
      expect(formatTime(sep!.at)).toBe("07:00");
    });
  });

  // 回帰: 過去（完了済み）デイリーの終了時刻を編集できること。
  // 次デイリーと境界（Separator）を共有している場合、その編集が次デイリーの開始にも連動すること。
  // 旧実装は終了時刻の基準日に開始時刻（startedAt）を使っており、日跨ぎデイリーで終了が
  // 開始日へずれて正しく編集できなかった。
  it("回帰: 過去デイリーの終了時刻を編集でき、共有境界を介して次デイリーへ連動する", async () => {
    // daily1（完了）と daily2 が終了/開始境界 sepShared を共有（連続）
    const sepStart = buildSeparator({
      id: "sep-a" as SeparatorId,
      at: `${TEST_DATE}T06:00:00.000Z`,
    });
    const sepShared = buildSeparator({
      id: "sep-shared" as SeparatorId,
      at: `${TEST_DATE}T13:00:00.000Z`, // JST では 22:00
    });
    const sepEnd2 = buildSeparator({
      id: "sep-c" as SeparatorId,
      at: "2026-05-29T13:00:00.000Z",
    });
    const daily1 = buildDaily({
      id: "daily-1" as DailyId,
      startSeparatorId: sepStart.id,
      endSeparatorId: sepShared.id,
      displayStartDate: TEST_DATE,
      displayEndDate: TEST_DATE,
      body: "デイリー1メモ",
    });
    const daily2 = buildDaily({
      id: "daily-2" as DailyId,
      startSeparatorId: sepShared.id,
      endSeparatorId: sepEnd2.id,
      displayStartDate: "2026-05-29",
      displayEndDate: "2026-05-29",
      body: "デイリー2メモ",
    });
    await testDb.separators.bulkAdd([sepStart, sepShared, sepEnd2]);
    await testDb.dailies.bulkAdd([daily1, daily2]);

    renderWithProviders(<DailyPage />);

    // focusedDate = 2026-05-28 → daily1 が表示される
    await userEvent.click(await screen.findByText("デイリー1メモ"));

    const endInput = await screen.findByLabelText("終了時刻");
    fireEvent.change(endInput, { target: { value: "09:15" } });

    // 終了時刻が入力値どおりに往復する
    await waitFor(async () => {
      const sep = await testDb.separators.get("sep-shared");
      expect(formatTime(sep!.at)).toBe("09:15");
    });
    // 共有境界なので daily2 は依然として同じ Separator を開始に参照（＝連動）
    const d2 = await testDb.dailies.get("daily-2" as DailyId);
    expect(d2!.startSeparatorId).toBe("sep-shared");
  });

  // 回帰（症状2）: 開始時刻の編集は終了時刻の表示状態（入力可否）を変えてはならない。
  // 進行中（終了境界なし）デイリーは、開始時刻を編集しても終了は点線プレースホルダのまま。
  it("回帰: 進行中デイリーで開始時刻を編集しても終了は進行中プレースホルダのまま", async () => {
    const sep = buildSeparator({ id: "sep-1" as SeparatorId });
    const daily = buildDaily({
      id: "daily-1" as DailyId,
      startSeparatorId: sep.id,
      endSeparatorId: null,
      displayStartDate: TEST_DATE,
      displayEndDate: TEST_DATE,
      body: "進行中メモ",
    });
    await testDb.separators.add(sep);
    await testDb.dailies.add(daily);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("進行中メモ"));

    const startInput = await screen.findByLabelText("開始時刻");
    fireEvent.change(startInput, { target: { value: "07:30" } });

    // 開始編集後も終了は進行中プレースホルダのまま（入力欄は出ない）
    expect(await screen.findByLabelText("終了時刻（進行中）")).toBeInTheDocument();
    expect(screen.queryByLabelText("終了時刻")).not.toBeInTheDocument();
  });

  // 回帰（症状2）: 完了済みデイリーは、開始時刻を編集しても終了時刻の入力欄が維持され値も保持される。
  it("回帰: 完了済みデイリーで開始時刻を編集しても終了時刻の入力欄は維持される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("起床メモ"));

    const endBefore = (await screen.findByLabelText("終了時刻")) as HTMLInputElement;
    const endValueBefore = endBefore.value;

    const startInput = await screen.findByLabelText("開始時刻");
    fireEvent.change(startInput, { target: { value: "07:30" } });

    // 終了時刻の入力欄は維持され、進行中プレースホルダには切り替わらない
    const endAfter = (await screen.findByLabelText("終了時刻")) as HTMLInputElement;
    expect(endAfter).toBeInTheDocument();
    expect(endAfter.value).toBe(endValueBefore);
    expect(screen.queryByLabelText("終了時刻（進行中）")).not.toBeInTheDocument();
  });

  it("TC-NEW-06: 睡眠リンク表示に就寝時刻（開始）と起床時刻（終了）が併記される", async () => {
    // seedDailyWithSleep: 「前回の睡眠」が startedAt=06:30(UTC) / endedAt=06:30(UTC) のダミー
    // 実際の値: sleepPrev.startedAt = ${TEST_DATE}T00:30:00.000Z / endedAt = ${TEST_DATE}T06:30:00.000Z
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    // デイリードロワーを開く
    await userEvent.click(await screen.findByText("起床メモ"));

    // 睡眠リンク（🔗）表示エリア
    const linkWrap = await screen.findByLabelText("睡眠リンク");
    expect(linkWrap).not.toBeNull();

    // 就寝時刻（linkedSleep.startedAt）が表示されること
    // formatTime(${TEST_DATE}T00:30:00.000Z) はローカル時刻。UTC+9(JST)では "09:30" になるが
    // テスト環境のタイムゾーンに依存するため、aria-label で確認する
    expect(screen.getByLabelText("就寝時刻")).toBeInTheDocument();
    // 起床時刻（linkedSleep.endedAt）が表示されること
    expect(screen.getByLabelText("起床時刻")).toBeInTheDocument();
  });

  it("TC-NEW-01: 開始時刻が睡眠の起床時刻と一致するとき🔗と睡眠名が表示され、開始時刻を変更すると薄くなる", async () => {
    // seedDailyWithSleep: 開始境界(06:30 UTC) ＝ 「前回の睡眠」の起床(endedAt 06:30 UTC) で一致
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("起床メモ"));

    // 🔗リンクに睡眠名が表示され、一致しているので不透明（opacity:1）
    // TC-NEW-07 でタイムラインにも「前回の睡眠」カードが表示されるため、
    // aria-label="睡眠リンク" の要素を直接取得して確認する
    const linkWrap = await screen.findByLabelText("睡眠リンク");
    expect(linkWrap).not.toBeNull();
    expect(linkWrap).toHaveStyle({ opacity: "1" });

    // 開始時刻を一致しない値に変更すると🔗が薄くなる（opacity:0.35）
    const startInput = await screen.findByLabelText("開始時刻");
    fireEvent.change(startInput, { target: { value: "07:00" } });

    await waitFor(() => {
      const wrap = screen.getByLabelText("睡眠リンク");
      expect(wrap).toHaveStyle({ opacity: "0.35" });
    });
  });

  // §6.2 境界セレクタ ----------------------------------------------------------

  /** 前・中・次の連続した3デイリー（中日に prev/next 両方が存在）をシードする。 */
  async function seedThreeConsecutiveDailies(): Promise<void> {
    const sep0 = buildSeparator({ id: "s0" as SeparatorId, at: "2026-05-27T06:00:00.000Z" });
    const sepA = buildSeparator({ id: "sA" as SeparatorId, at: "2026-05-27T21:00:00.000Z" });
    const sepB = buildSeparator({ id: "sB" as SeparatorId, at: "2026-05-28T21:00:00.000Z" });
    const d0 = buildDaily({
      id: "d0" as DailyId,
      startSeparatorId: sep0.id,
      endSeparatorId: sepA.id,
      displayStartDate: "2026-05-27",
      displayEndDate: "2026-05-27",
      body: "前日メモ",
    });
    // 中日（focusedDate=TEST_DATE で表示される）。開始=sepA(前と共有)・終了=sepB(次と共有)
    const d1 = buildDaily({
      id: "d1" as DailyId,
      startSeparatorId: sepA.id,
      endSeparatorId: sepB.id,
      displayStartDate: TEST_DATE,
      displayEndDate: TEST_DATE,
      body: "中日メモ",
    });
    const d2 = buildDaily({
      id: "d2" as DailyId,
      startSeparatorId: sepB.id,
      endSeparatorId: null,
      displayStartDate: "2026-05-29",
      displayEndDate: "2026-05-29",
      body: "翌日メモ",
    });
    await testDb.separators.bulkAdd([sep0, sepA, sepB]);
    await testDb.dailies.bulkAdd([d0, d1, d2]);
  }

  it("§6.2: 中間デイリーは開始・終了とも境界セレクタが表示され『共有』が選択されている", async () => {
    await seedThreeConsecutiveDailies();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("中日メモ"));

    const startSel = (await screen.findByLabelText("開始境界の選択")) as HTMLSelectElement;
    const endSel = (await screen.findByLabelText("終了境界の選択")) as HTMLSelectElement;
    expect(startSel.value).toBe("shared");
    expect(endSel.value).toBe("shared");
  });

  it("§6.2: 一番最初/最後のデイリーは境界セレクタを表示しない（素の時刻）", async () => {
    // 単一デイリー（前後の隣接なし）
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("起床メモ"));

    expect(await screen.findByLabelText("開始時刻")).toBeInTheDocument();
    expect(screen.queryByLabelText("開始境界の選択")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("終了境界の選択")).not.toBeInTheDocument();
  });

  it("§6.2: 終了境界を『＋新規追加』にすると次デイリーと切り離され gap になる（連動解除）", async () => {
    await seedThreeConsecutiveDailies();

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("中日メモ"));

    const endSel = await screen.findByLabelText("終了境界の選択");
    fireEvent.change(endSel, { target: { value: "own" } });

    await waitFor(async () => {
      const d1after = await testDb.dailies.get("d1" as DailyId);
      // 中日は独自の終了境界を持つ（次デイリーの開始境界 sB とは別）
      expect(d1after!.endSeparatorId).not.toBe("sB");
      expect(d1after!.endSeparatorId).not.toBeNull();
    });
    // 次デイリーの開始境界は変わらない（隣接は不変＝gap）
    const d2after = await testDb.dailies.get("d2" as DailyId);
    expect(d2after!.startSeparatorId).toBe("sB");
  });

  it("§6.2: 終了境界を『次のデイリーの開始』に戻すと共有（連動）に復帰する", async () => {
    await seedThreeConsecutiveDailies();
    // 中日 d1 を独自終了境界（gap）にしておく
    const ownEnd = buildSeparator({ id: "s-own" as SeparatorId, at: "2026-05-28T20:00:00.000Z" });
    await testDb.separators.add(ownEnd);
    await testDb.dailies.update("d1" as DailyId, { endSeparatorId: ownEnd.id });

    renderWithProviders(<DailyPage />);

    await userEvent.click(await screen.findByText("中日メモ"));

    const endSel = (await screen.findByLabelText("終了境界の選択")) as HTMLSelectElement;
    expect(endSel.value).toBe("own");
    fireEvent.change(endSel, { target: { value: "shared" } });

    await waitFor(async () => {
      const d1after = await testDb.dailies.get("d1" as DailyId);
      // 次デイリーの開始境界 sB を共有＝連動に復帰
      expect(d1after!.endSeparatorId).toBe("sB");
    });
  });

  it("TC-DT4-06: デイリードロワーの開始/終了に日付欄が表示され、開始の日付欄を変更すると境界の日付が更新される", async () => {
    await seedDailyWithSleep(testDb);

    renderWithProviders(<DailyPage />);

    // デイリードロワーを開く
    await userEvent.click(await screen.findByText("起床メモ"));

    // 開始に日付欄が表示されること
    expect(await screen.findByLabelText("開始 日付")).toBeInTheDocument();
    // 開始時刻欄（HH:mm）も引き続き表示される
    expect(screen.getByLabelText("開始時刻")).toBeInTheDocument();

    // 開始の日付欄を別の日付に変更
    const startDateInput = screen.getByLabelText("開始 日付");
    fireEvent.change(startDateInput, { target: { value: "2026-05-27" } });

    // 境界（Separator）の日付が 2026-05-27 に更新されること
    await waitFor(async () => {
      const sep = await testDb.separators.get("sep-start");
      const sepDate = new Date(sep!.at).toLocaleDateString("sv-SE");
      expect(sepDate).toBe("2026-05-27");
    });
  });
});
