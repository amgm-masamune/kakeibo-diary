// src/Timeline.jsx — block-based timeline w/ time-anchored hour rule overlay
//
// 設計方針（リライト後）:
// 1) アクティビティは従来通りフロー配置。各カードに data-time-start / data-time-end を付与。
// 2) 時刻罫線（13:--- など）は別レイヤー（absolute overlay）として描画。
//    各時刻の縦位置は、レイアウト後にカードの実位置から計算する：
//       - hMin を含むカードがあれば、そのカード内の比例位置に置く
//       - 含むカードが無ければ、前後カードの隙間で時間比例位置に置く
//    これにより、罫線は「カードを横切らず、カード背景に自然に隠される」状態になる。
// 3) ブロック内のアクティビティ間に時間ギャップがある場合は、比例した spacer を挿入し、
//    罫線同士が縦に潰れないだけの視覚的余白を確保する。
// 4) プロジェクト縦ルールは従来通り 1 本の絶対配置要素として、ブロック全高に描く。
//    （ルールも不透明色なので罫線を自然に分断する）
//
// 結果として 時刻罫線は「ガター内ラベル → ルール直前まで」と「カード右端 → 右端」のみ
// に見え、カードや縦ルールを横切らない。

const { useRef, useState, useLayoutEffect, useEffect } = React;

const HOUR_GUTTER  = 32;
const RULE_W       = 3;
const CARD_LEFT    = 16;
const CHILD_INDENT = 20;
const MIN_HOUR_GAP_PX = 22;      // 罫線同士の最低縦間隔

// ─── 時間ギャップに比例した spacer 高さ ───────────────────
// gap 内にある時刻罫線が縦に潰れないだけの最小高さを返す。
function gapHeight(prevEndMin, nextStartMin) {
  const gap = nextStartMin - prevEndMin;
  if (gap <= 25) return 0;
  // gap 内に含まれる時刻境界数を数え、それぞれが十分な縦間隔を持つよう確保する
  const firstHr = Math.ceil((prevEndMin + 1) / 60);
  const lastHr  = Math.floor((nextStartMin - 1) / 60);
  const hourCount = Math.max(0, lastHr - firstHr + 1);
  // 時刻 N 個分のスペース + 余白。最低でも経過時間に比例した高さを確保。
  const fromHours = hourCount * 32 + 6;
  const fromTime  = Math.round((gap / 60) * 18);
  return Math.max(fromHours, fromTime);
}

// ─── buildBlocks: 上位アクティビティをプロジェクト単位でグループ化 ─────
function buildBlocks(activities) {
  const blocks = [];
  let cur = null;
  for (const a of activities) {
    if (a.isEvent) {
      if (cur) { blocks.push(cur); cur = null; }
      blocks.push({ kind: 'event', activity: a });
      continue;
    }
    const pid = a.projectIds?.[0] ?? null;
    if (!cur || cur.projectId !== pid) {
      if (cur) blocks.push(cur);
      cur = { kind: 'project', projectId: pid, items: [] };
    }
    cur.items.push(a);
  }
  if (cur) blocks.push(cur);
  return blocks;
}

function blockTimeRange(items) {
  const start = items[0].start;
  const ends  = items.map(a => a.end ?? a.start);
  return { start, end: Math.max(...ends) };
}

const safeEnd = (a) => a.end ?? a.start;

// ─── Timeline ──────────────────────────────────────────────
function Timeline({ activities, dailyWakeAt, dailySleepAt, onOpen, onAddSub, showImportance, showHourRules }) {
  const containerRef = useRef(null);
  const [hourPositions, setHourPositions] = useState([]);
  const [tick, setTick] = useState(0);

  const blocks    = buildBlocks(activities);
  const startHour = Math.floor((dailyWakeAt ?? 0) / 60);
  const endHour   = Math.ceil((dailySleepAt ?? 24 * 60) / 60);
  const daily     = window.DAILY;

  // Re-measure on resize
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !containerRef.current) return;
    const ro = new ResizeObserver(() => setTick(t => t + 1));
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!showHourRules || !containerRef.current) {
      setHourPositions([]);
      return;
    }
    const container = containerRef.current;
    const cr = container.getBoundingClientRect();

    // 時間スパンを持つカード要素を収集
    const anchors = [...container.querySelectorAll('[data-time-start]')].map(el => {
      const r = el.getBoundingClientRect();
      return {
        startMin: +el.dataset.timeStart,
        endMin:   +el.dataset.timeEnd,
        top:      r.top - cr.top,
        bottom:   r.bottom - cr.top,
        isLeaf:   el.dataset.timeLeaf === '1',
      };
    });

    // leaf を優先（細かい子カードが先に hit する）、次に開始時刻昇順
    const sortedAnchors = [...anchors].sort((a, b) => {
      if (a.isLeaf !== b.isLeaf) return a.isLeaf ? -1 : 1;
      return (a.endMin - a.startMin) - (b.endMin - b.startMin);
    });
    const timeSorted = [...anchors].sort((a, b) => a.startMin - b.startMin || a.top - b.top);

    const positions = [];
    let lastTop = -Infinity;

    for (let h = startHour; h <= endHour; h++) {
      const hMin = h * 60;
      const wrap = h >= 24 ? h - 24 : h;

      // hMin を「中に含む」カード（leaf 優先）を探す。
      // 厳密な包含のみ（startMin == hMin の場合はカードの「上」に置くため除外）。
      const containing = sortedAnchors.find(
        a => a.endMin > a.startMin && a.startMin < hMin && a.endMin > hMin
      );

      let top;
      if (containing) {
        const span = containing.endMin - containing.startMin;
        const frac = (hMin - containing.startMin) / span;
        top = containing.top + frac * (containing.bottom - containing.top);
      } else {
        // 含むカードが無い → 前後の隙間で時間比例配置
        const prev = [...timeSorted].filter(a => a.endMin <= hMin).pop();
        const next = timeSorted.find(a => a.startMin >= hMin);
        if (prev && next && next.startMin > prev.endMin && next.top > prev.bottom) {
          const frac = (hMin - prev.endMin) / (next.startMin - prev.endMin);
          top = prev.bottom + frac * (next.top - prev.bottom);
          // カード境界に着地する場合はわずかに離して、罫線がカード縁に被らないようにする
          if (frac > 0.95) top = Math.min(top, next.top - 5);
          if (frac < 0.05) top = Math.max(top, prev.bottom + 5);
        } else if (next) {
          top = Math.max(0, next.top - 6);
        } else if (prev) {
          top = prev.bottom + 6;
        } else {
          top = 8;
        }
      }

      // 罫線同士が縦に潰れないよう最低間隔を確保
      if (top < lastTop + MIN_HOUR_GAP_PX) top = lastTop + MIN_HOUR_GAP_PX;
      lastTop = top;
      positions.push({ hour: wrap, top });
    }

    setHourPositions(prev => {
      // 不要な再レンダリングを避ける
      if (prev.length !== positions.length) return positions;
      for (let i = 0; i < positions.length; i++) {
        if (Math.abs(prev[i].top - positions[i].top) > 0.5 || prev[i].hour !== positions[i].hour) {
          return positions;
        }
      }
      return prev;
    });
  });

  return (
    <div
      ref={containerRef}
      style={{ position: 'relative', paddingLeft: HOUR_GUTTER, paddingRight: 18 }}
    >
      {/* 時刻罫線オーバーレイ — カードよりも下のレイヤー */}
      {showHourRules && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0, bottom: 0,
            left: 0, right: 0,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        >
          {hourPositions.map(({ hour, top }) => (
            <div key={`hr-${hour}`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
              <span style={{
                position: 'absolute',
                top: top - 7,
                left: 2,
                width: HOUR_GUTTER - 6,
                fontFamily: 'var(--font-mono)', fontSize: 10.5, fontWeight: 400,
                color: 'var(--text-tertiary)', letterSpacing: '.02em',
                textAlign: 'right', userSelect: 'none',
              }}>{String(hour).padStart(2, '0')}:</span>
              <span style={{
                position: 'absolute',
                top: top,
                left: HOUR_GUTTER - 2,
                right: 4,
                borderTop: '1px dashed rgba(120,140,170,.22)',
              }}/>
            </div>
          ))}
        </div>
      )}

      {/* カードレイヤー — z-index で罫線より上に */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <PrevSleepBlock daily={daily} />

        {blocks.map((block, i) => {
          if (block.kind === 'event') {
            return <EventMarker key={`ev-${i}`} a={block.activity} />;
          }
          const prevBlock = blocks[i - 1];
          const nextBlock = blocks[i + 1];
          return (
            <ProjectBlockGroup
              key={`blk-${i}`}
              block={block}
              prevBlock={prevBlock}
              nextBlock={nextBlock}
              showImportance={showImportance}
              onOpen={onOpen}
              onAddSub={onAddSub}
            />
          );
        })}
      </div>
    </div>
  );
}

// ─── ProjectBlockGroup ─────────────────────────────────────
function ProjectBlockGroup({ block, prevBlock, showImportance, onOpen, onAddSub }) {
  const project   = block.projectId ? window.projectById(block.projectId) : null;
  const ruleColor = project ? `var(--proj-${project.color})` : null;
  const items     = block.items;

  // ブロック内 flow を構築：activity / spacer / child を順序付き配列に
  const flow = [];
  let lastEnd = null;

  for (let i = 0; i < items.length; i++) {
    const a = items[i];
    const hasKids = (a.children || []).length > 0;

    // 直前との時間ギャップに応じて spacer を挟む
    if (lastEnd != null) {
      const h = gapHeight(lastEnd, a.start);
      if (h > 0) flow.push({ type: 'spacer', height: h, key: `sp-${i}` });
    }

    flow.push({
      type: 'activity', activity: a, depth: 0,
      isFirst: i === 0,
      isLast: i === items.length - 1 && !hasKids,
      isLeaf: !hasKids,
    });

    if (hasKids) {
      let lastChildEnd = a.start;
      for (let j = 0; j < a.children.length; j++) {
        const c = a.children[j];
        const h = gapHeight(lastChildEnd, c.start);
        if (h > 0) flow.push({ type: 'spacer', height: h, key: `sp-${i}-${j}` });
        flow.push({
          type: 'activity', activity: c, depth: 1,
          isFirst: false,
          isLast: i === items.length - 1 && j === a.children.length - 1,
          isLeaf: true,
        });
        lastChildEnd = safeEnd(c);
      }
      lastEnd = Math.max(...a.children.map(safeEnd), safeEnd(a));
    } else {
      lastEnd = safeEnd(a);
    }
  }

  const blockTopMargin = project ? 24 : 8;

  return (
    <div style={{ position: 'relative', marginTop: blockTopMargin }}>
      {/* プロジェクト縦ルール（ブロック全高） */}
      {ruleColor && (
        <span style={{
          position: 'absolute',
          left: 0, top: 0, bottom: 0,
          width: RULE_W,
          background: ruleColor,
          borderRadius: 2,
          pointerEvents: 'none',
          zIndex: 2,
        }} />
      )}

      <ProjectHeading project={project} items={items} onAddSub={onAddSub} />

      {flow.map((item, j) => {
        if (item.type === 'spacer') {
          return <div key={item.key} style={{ height: item.height }} />;
        }
        return (
          <ActivityRow
            key={item.activity.id}
            a={item.activity}
            depth={item.depth}
            isFirst={item.isFirst}
            isLast={item.isLast}
            isLeaf={item.isLeaf}
            onOpen={onOpen}
            showImportance={showImportance}
          />
        );
      })}
    </div>
  );
}

// ─── PrevSleepBlock ────────────────────────────────────────
function PrevSleepBlock({ daily }) {
  if (!daily?.prevSleepAt) return null;
  const project   = daily.prevSleepProjectId ? window.projectById(daily.prevSleepProjectId) : null;
  const sleepMins = (24 * 60 - daily.prevSleepAt) + daily.wakeAt;
  const sleepColor = 'var(--kind-event-sleep)';
  const sleepSoft  = 'var(--kind-event-sleep-soft)';

  return (
    <div style={{
      margin: '0 0 6px',
      background: sleepSoft,
      border: '1px solid rgba(91,107,180,.22)',
      borderRadius: 'var(--radius-md)',
      padding: '9px 12px 9px 14px',
      display: 'flex', alignItems: 'center', gap: 10,
      position: 'relative',
    }}>
      <span style={{
        width: 28, height: 28, borderRadius: 8, flexShrink: 0,
        background: 'rgba(91,107,180,.18)', color: sleepColor,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <window.KindIcon kindId="sleep" size={14} />
      </span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 12, fontWeight: 500, color: sleepColor, letterSpacing: '.03em' }}>
          睡眠
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 5, marginTop: 2,
          fontSize: 10.5, color: 'var(--text-secondary)',
        }}>
          <span style={{ fontFamily: 'var(--font-mono)' }}>
            {window.fmtTime(daily.prevSleepAt)}→{window.fmtTime(daily.wakeAt)}
          </span>
          <span style={{ color: 'var(--text-tertiary)' }}>·</span>
          <span>{window.fmtDuration(0, sleepMins)}</span>
        </div>
      </div>
      {project && <window.ProjectSubBadge project={project} size="sm" />}
    </div>
  );
}

// ─── EventMarker (起床 / 就寝) ──────────────────────────
function EventMarker({ a }) {
  const isWake = a.isEvent === 'wake';
  const color  = isWake ? 'var(--kind-event-wake)'      : 'var(--kind-event-sleep)';
  const soft   = isWake ? 'var(--kind-event-wake-soft)' : 'var(--kind-event-sleep-soft)';
  const label  = isWake ? '起床' : '就寝';
  return (
    <div
      data-time-start={a.start}
      data-time-end={a.start}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '10px 0',
        position: 'relative',
        background: 'var(--bg)',  // 罫線を隠す
      }}
    >
      <span style={{
        width: 26, height: 26, borderRadius: 999,
        background: soft, color,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <window.KindIcon kindId={a.isEvent} size={14} />
      </span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color, fontWeight: 500 }}>
        {window.fmtTime(a.start)}
      </span>
      <span style={{ fontSize: 12.5, fontWeight: 500, color, letterSpacing: '.04em' }}>
        {label}
      </span>
      <span style={{ flex: 1, borderTop: `1px dashed ${color}`, opacity: .4 }} />
    </div>
  );
}

// ─── ProjectHeading ────────────────────────────────────────
function ProjectHeading({ project, items, onAddSub }) {
  if (!project) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '18px 0 8px',
        color: 'var(--text-tertiary)', fontSize: 10.5, letterSpacing: '.12em',
      }}>
        <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        <span style={{ fontFamily: 'var(--font-mono)' }}>未分類</span>
        <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
      </div>
    );
  }

  const { start, end } = blockTimeRange(items);
  const paySum = items.reduce((s, a) => s + window.activityPaymentTotal(a), 0);
  const col  = `var(--proj-${project.color})`;
  const soft = `var(--proj-${project.color}-soft)`;
  const text = `var(--proj-${project.color}-text)`;

  return (
    <div style={{ marginLeft: CARD_LEFT, paddingTop: 4, paddingBottom: 6, position: 'relative' }}>
      <div style={{
        background: soft,
        border: `1px solid ${col}28`,
        borderRadius: 8,
        padding: '8px 10px',
        display: 'flex', alignItems: 'center', gap: 9,
        overflow: 'hidden',
      }}>
        <span style={{
          width: 28, height: 28, borderRadius: 7, flexShrink: 0,
          background: `${col}22`, color: text,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <window.ProjectIcon name={project.icon} size={15} />
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{
            fontSize: 13, fontWeight: 600, color: text,
            letterSpacing: '.01em', lineHeight: 1.3,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>{project.title}</div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 5, marginTop: 2,
            fontSize: 10.5, color: text, opacity: .8,
          }}>
            <span style={{ fontFamily: 'var(--font-mono)' }}>
              {window.fmtTime(start)}–{window.fmtTime(end)}
            </span>
            <span>·</span>
            <span>{window.fmtDuration(start, end)}</span>
            {paySum > 0 && (
              <>
                <span>·</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                  ¥{paySum.toLocaleString()}
                </span>
              </>
            )}
          </div>
        </div>
        <button
          onClick={() => onAddSub?.(project.id)}
          aria-label="サブアクティビティを追加"
          style={{
            width: 26, height: 26, borderRadius: 7, flexShrink: 0,
            background: `${col}18`, color: text,
            border: `1px solid ${col}44`,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}>
          <window.IconPlus size={13} />
        </button>
      </div>
    </div>
  );
}

// ─── ActivityRow ───────────────────────────────────────────
function ActivityRow({ a, depth, isFirst, isLast, isLeaf, onOpen, showImportance }) {
  const isChild = depth === 1;
  const endMin  = safeEnd(a);

  return (
    <div
      data-time-start={a.start}
      data-time-end={endMin}
      data-time-leaf={isLeaf ? '1' : '0'}
      style={{
        position: 'relative',
        paddingLeft: CARD_LEFT + (isChild ? CHILD_INDENT : 0),
        paddingTop:  isFirst ? 8 : 4,
        paddingBottom: isLast ? 2 : 4,
      }}
    >
      {/* 子アクティビティのインデント接続線 */}
      {isChild && (
        <span style={{
          position: 'absolute',
          left: CARD_LEFT + 4,
          top: 0, bottom: 0,
          borderLeft: '1.5px dashed var(--border-strong)',
        }} />
      )}
      <window.ActivityCard a={a} onOpen={onOpen} showImportance={showImportance} />
    </div>
  );
}

Object.assign(window, { Timeline, buildBlocks });
