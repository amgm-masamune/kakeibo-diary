// timeline.jsx — Timeline rendering: project headers + activity cards

const { useMemo } = React;

// ---- helpers ----------------------------------------------------------
function parseTime(t) {
  // Handles "25:00" (next day) too
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}
function fmtDur(min) {
  if (min < 60) return min + 'm';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? h + 'h' : h + 'h' + m + 'm';
}
function fmtYen(n) {
  return '¥' + n.toLocaleString('en-US');
}
function paymentTotal(act) {
  if (!act.payment) return 0;
  return act.payment.items.reduce((s, x) => s + x.amount, 0);
}

// Group adjacent same-project root activities so we can render a project header
function groupRoots(activities) {
  const roots = activities.filter(a => !a.parent);
  const groups = [];
  let i = 0;
  while (i < roots.length) {
    const r = roots[i];
    const proj = (r.projects && r.projects[0]) || null;
    // only group kamakura activities into a project header; life is omitted from header
    if (proj === 'kamakura') {
      const g = { project: 'kamakura', items: [r] };
      let j = i + 1;
      while (j < roots.length && roots[j].projects && roots[j].projects[0] === 'kamakura') {
        g.items.push(roots[j]);
        j++;
      }
      groups.push(g);
      i = j;
    } else {
      groups.push({ project: proj, items: [r] });
      i++;
    }
  }
  return groups;
}

// ---- Activity card ----------------------------------------------------
function ActivityCard({ act, onTap, isFirst, isLast }) {
  const kind = KIND_STYLES[act.kind] || KIND_STYLES.rest;
  const iconName = KIND_ICONS[act.kind] || 'clock';
  const dur = parseTime(act.end) - parseTime(act.start);
  const pay = paymentTotal(act);
  const imp = act.importance || 'medium';
  const indent = act.depth || 0;
  const incomplete = !act.end;

  return (
    <div className="act-wrap" style={{ paddingLeft: indent * 18 }}>
      {/* Hierarchy bracket */}
      {indent > 0 && (
        <div className="act-indent" style={{ width: 0, position: 'absolute', left: (indent - 1) * 18 + 4, top: 0, bottom: 0 }}>
          <div className="v" style={{ left: 0 }} />
          <div className="branch" style={{ left: 0 }} />
        </div>
      )}

      <div className={`act-card imp-${imp}`} onClick={() => onTap(act)}>
        <div className="act-left" style={{ background: kind.color }} />
        <div className="act-body">
          <div className="act-row1">
            <span className="act-kind" style={{ background: kind.soft, color: kind.color }}>
              <Icon name={iconName} size={11} style={{ marginRight: 3, verticalAlign: '-2px' }}/>
              {kind.label}
            </span>
            <span className="act-title">{act.title}</span>
          </div>
          <div className="act-row2">
            <span className="act-time">
              {act.start}<span className="dash">→</span>{act.end}
            </span>
            <span className="act-dur">{fmtDur(dur)}</span>
            {pay > 0 && (
              <span className="act-pay"><span className="yen">¥</span>{pay.toLocaleString('en-US')}</span>
            )}
            {(act.tags || []).slice(0, 2).map(t => (
              <span key={t} className="act-tag">{t}</span>
            ))}
            {incomplete && <span className="act-incomplete">UNCOMPLETE</span>}
          </div>
        </div>

        {/* Hierarchy nudge buttons */}
        <div className="act-right" onClick={e => e.stopPropagation()}>
          {isFirst && indent === 0 ? (
            <button className="level-btn" title="上のアクティビティへ"><Icon name="chev-up" size={14}/></button>
          ) : (
            <button className="level-btn" title="階層を上げる" disabled={indent === 0}><Icon name="indent-out" size={14}/></button>
          )}
          {isLast && indent === 0 ? (
            <button className="level-btn" title="下のアクティビティへ"><Icon name="chev-down" size={14}/></button>
          ) : (
            <button className="level-btn" title="階層を下げる"><Icon name="indent-in" size={14}/></button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- Project header card ----------------------------------------------
function ProjectHeader({ projectId, items }) {
  const p = PROJECTS[projectId];
  if (!p) return null;
  const firstStart = items.reduce((m, a) => Math.min(m, parseTime(a.start)), Infinity);
  const lastEnd = items.reduce((m, a) => Math.max(m, parseTime(a.end)), -Infinity);
  const total = lastEnd - firstStart;
  // sum payments incl children
  let payTotal = 0;
  const payByKind = {};
  for (const a of ACTIVITIES) {
    if (a.projects && a.projects.includes(projectId) && a.payment) {
      for (const it of a.payment.items) {
        payTotal += it.amount;
        payByKind[it.label] = (payByKind[it.label] || 0) + it.amount;
      }
    }
  }
  const barColors = {
    '交通費': '#4A90E2', '飲み物代': '#7B6FB5', 'インテリア': '#8B7DBE',
    '食費': '#E0A12F', '娯楽': '#E07A5F',
  };

  const startH = Math.floor(firstStart / 60), startM = firstStart % 60;
  const endH = Math.floor(lastEnd / 60), endM = lastEnd % 60;
  const fmtT = (h, m) => `${h}:${String(m).padStart(2, '0')}`;

  return (
    <div className="proj-head">
      <div className="top">
        <div className="proj-icon" style={{ background: p.color }}>{p.icon}</div>
        <div className="name">
          {p.name}{p.year && <span className="year">({p.year})</span>}
        </div>
        <button className="add-sub"><Icon name="plus" size={11}/> サブ追加</button>
      </div>
      <div className="meta">
        <span>{fmtT(startH, startM)} – {fmtT(endH, endM)}</span>
        <span>・{fmtDur(total)}</span>
        {payTotal > 0 && <span className="pay-total" style={{ marginLeft: 'auto', fontFamily: 'var(--font-en)', fontWeight: 800 }}>{fmtYen(payTotal)}</span>}
      </div>
      {payTotal > 0 && (
        <div className="bar">
          {Object.entries(payByKind).map(([k, v]) => (
            <span key={k} style={{
              width: (v / payTotal * 100) + '%',
              background: barColors[k] || p.color,
            }}/>
          ))}
        </div>
      )}
    </div>
  );
}

// ---- Timeline event row (wake / sleep) --------------------------------
function TimelineEvent({ kind, label, time }) {
  return (
    <div className={`tl-event ${kind}`}>
      <div className="ev-dot">
        <Icon name={kind === 'wake' ? 'sun' : 'moon'} size={14}/>
      </div>
      <span className="ev-label">{label}</span>
      <span className="ev-time">{time}</span>
    </div>
  );
}

// ---- Time-gap divider --------------------------------------------------
function TimeGap({ from, to }) {
  const min = parseTime(to) - parseTime(from);
  return (
    <div className="time-gap">
      <span>{from} → {to} · 空き時間 {fmtDur(min)}</span>
    </div>
  );
}

window.ActivityCard = ActivityCard;
window.ProjectHeader = ProjectHeader;
window.TimelineEvent = TimelineEvent;
window.TimeGap = TimeGap;
window.groupRoots = groupRoots;
window.parseTime = parseTime;
window.fmtDur = fmtDur;
window.fmtYen = fmtYen;
window.paymentTotal = paymentTotal;
