// app.jsx — Main diary app

const { useState, useEffect, useMemo } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "calendarMode": "week",
  "density": "comfy",
  "showHourRules": true,
  "showProjectHeader": true,
  "accent": "#E07A5F"
}/*EDITMODE-END*/;

function App() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedAct, setSelectedAct] = useState(null);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('daily');
  const [extraActs, setExtraActs] = useState([]);
  const t = (typeof useTweaks === 'function') ? useTweaks(TWEAK_DEFAULTS) : { tweaks: TWEAK_DEFAULTS, setTweak: () => {} };
  const tweaks = t.tweaks || TWEAK_DEFAULTS;
  const setTweak = t.setTweak || (() => {});

  // Apply accent color to CSS
  useEffect(() => {
    if (tweaks.accent) {
      document.documentElement.style.setProperty('--proj-kamakura', tweaks.accent);
    }
  }, [tweaks.accent]);

  // Add a synthesized "in-progress" activity for demo
  const allActivities = useMemo(() => {
    return [...ACTIVITIES, ...extraActs];
  }, [extraActs]);

  // Group activities into rendering blocks
  const groups = useMemo(() => groupRoots(allActivities), [allActivities]);

  // Build a flat render plan
  const renderPlan = useMemo(() => buildRenderPlan(allActivities, groups, tweaks), [allActivities, groups, tweaks]);

  const onActTap = (act) => {
    setSelectedAct(act);
    setDrawerOpen(true);
  };
  const closeDrawer = () => { setDrawerOpen(false); };
  const onComplete = () => { setCompleteOpen(true); };
  const confirmComplete = (timeStr) => {
    setCompleteOpen(false);
    setDrawerOpen(false);
  };

  return (
    <div className="app">
      <div className="app-scroll" style={{ paddingTop: 56 }}>
        <AppHeader/>
        <Calendar mode={tweaks.calendarMode} onModeChange={(m) => setTweak('calendarMode', m)}/>
        <DailySummary onTap={() => onActTap({
          id: 'daily',
          title: '鎌倉旅行1日目',
          start: DAILY.wake, end: DAILY.sleep,
          kind: 'rest', importance: 'medium', tags: ['#旅行', '#鎌倉'],
          projects: ['kamakura'], note: DAILY.note,
        })}/>
        <div className="tl">
          <TimelineEvent kind="wake" label="起床" time={DAILY.wake}/>
          {renderPlan.map((node, i) => {
            if (node.type === 'projectHeader' && tweaks.showProjectHeader) {
              return <ProjectHeader key={'ph-' + i} projectId={node.projectId} items={node.items}/>;
            }
            if (node.type === 'activity') {
              return <ActivityCard
                key={node.act.id}
                act={node.act}
                onTap={onActTap}
                isFirst={node.isFirstRoot}
                isLast={node.isLastRoot}
              />;
            }
            if (node.type === 'gap') {
              return <TimeGap key={'gap-' + i} from={node.from} to={node.to}/>;
            }
            return null;
          })}
          <TimelineEvent kind="sleep" label="就寝" time={DAILY.sleep}/>
        </div>
      </div>

      <BottomNav active={activeNav} onChange={setActiveNav}/>
      <button className="fab"><Icon name="plus" size={22} color="white"/></button>

      <Drawer
        activity={selectedAct}
        open={drawerOpen}
        onClose={closeDrawer}
        onComplete={onComplete}
      />
      <CompleteModal open={completeOpen} onClose={() => setCompleteOpen(false)} onConfirm={confirmComplete}/>

      {typeof TweaksPanel === 'function' && (
        <TweaksPanel title="Tweaks">
          <TweakSection label="表示">
            <TweakRadio label="カレンダー" value={tweaks.calendarMode}
              options={[{ label: '週', value: 'week' }, { label: '月', value: 'month' }]}
              onChange={(v) => setTweak('calendarMode', v)}/>
            <TweakToggle label="プロジェクト見出し" value={tweaks.showProjectHeader} onChange={(v) => setTweak('showProjectHeader', v)}/>
            <TweakToggle label="時刻の罫線" value={tweaks.showHourRules} onChange={(v) => setTweak('showHourRules', v)}/>
          </TweakSection>
          <TweakSection label="アクセントカラー">
            <TweakColor label="プロジェクト色" value={tweaks.accent}
              options={['#E07A5F', '#3FA29C', '#8B7DBE', '#5681C2', '#E0A12F']}
              onChange={(v) => setTweak('accent', v)}/>
          </TweakSection>
        </TweaksPanel>
      )}
    </div>
  );
}

// ---- helpers -----------------------------------------------------------
function buildRenderPlan(activities, groups, tweaks) {
  const plan = [];
  // index helper
  const childrenOf = (parent) => activities.filter(a => a.parent === parent);
  const roots = activities.filter(a => !a.parent);

  // identify project blocks
  const projectBlocks = [];
  let i = 0;
  while (i < roots.length) {
    const proj = (roots[i].projects && roots[i].projects[0]) || null;
    if (proj === 'kamakura') {
      const block = { projectId: 'kamakura', start: i };
      while (i < roots.length && roots[i].projects && roots[i].projects[0] === 'kamakura') i++;
      block.end = i;
      projectBlocks.push(block);
    } else {
      i++;
    }
  }

  let cursor = 0;
  let blockIdx = 0;
  let prevEnd = null;
  while (cursor < roots.length) {
    // Project header?
    if (blockIdx < projectBlocks.length && cursor === projectBlocks[blockIdx].start) {
      const block = projectBlocks[blockIdx];
      const items = roots.slice(block.start, block.end);
      // collect all descendants for the project header's stats
      const allInBlock = [];
      for (const r of items) {
        allInBlock.push(r);
        for (const c of childrenOf(r.id)) allInBlock.push(c);
      }
      plan.push({ type: 'projectHeader', projectId: 'kamakura', items: allInBlock });
      blockIdx++;
    }

    const r = roots[cursor];
    // time gap before
    if (prevEnd && parseTime(r.start) - parseTime(prevEnd) >= 90) {
      plan.push({ type: 'gap', from: prevEnd, to: r.start });
    }
    plan.push({
      type: 'activity', act: r,
      isFirstRoot: cursor === 0,
      isLastRoot: cursor === roots.length - 1,
    });
    // children
    for (const c of childrenOf(r.id)) {
      plan.push({ type: 'activity', act: c });
    }
    prevEnd = r.end;
    cursor++;
  }
  return plan;
}

// ---- App header --------------------------------------------------------
function AppHeader() {
  return (
    <div className="hd">
      <div className="hd-row">
        <div>
          <div className="hd-dow">{DAILY.date.dow} · MAY 1, {DAILY.date.y}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
            <div className="hd-date-main">May 01</div>
            <div className="hd-date-jp">{DAILY.date.dowJP}曜日</div>
          </div>
        </div>
        <div className="hd-actions">
          <button className="icon-btn"><Icon name="search" size={16} color="var(--ink-2)"/></button>
          <button className="icon-btn"><Icon name="graph" size={16} color="var(--ink-2)"/></button>
        </div>
      </div>
    </div>
  );
}

// ---- Calendar ----------------------------------------------------------
function Calendar({ mode, onModeChange }) {
  const isWeek = mode === 'week';
  const weekCells = CAL_MONTH.filter(c => !c.pad).filter(c => c.d <= 7 && c.d >= 1); // rough: first 7 days starting from Fri 1
  // For the week view, take May 1 (Fri) + the surrounding 7 days from Sun..Sat that contain May 1.
  // May 1 2026 is Friday => Sun = Apr 26, Mon = 27, ..., Fri = May 1, Sat = May 2
  const weekViewCells = useMemo(() => {
    return [
      { d: 26, monthLabel: 'Apr', dow: 0, muted: true },
      { d: 27, dow: 1, muted: true },
      { d: 28, dow: 2, muted: true },
      { d: 29, dow: 3, muted: true },
      { d: 30, dow: 4, muted: true },
      { d: 1, dow: 5, today: true, dots: ['#E07A5F','#4FA08A','#5681C2'] },
      { d: 2, dow: 6, dots: ['#E07A5F','#4FA08A'] },
    ];
  }, []);

  return (
    <div className="cal">
      <div className="cal-head">
        <span className="cal-title">MAY 2026</span>
        <button className={`cal-toggle ${!isWeek ? 'open' : ''}`} onClick={() => onModeChange(isWeek ? 'month' : 'week')}>
          {isWeek ? 'WEEK' : 'MONTH'} <Icon name="chev-down" size={11} style={{ verticalAlign: '-1px' }} />
        </button>
      </div>
      <div className="cal-dow-row">
        {['S','M','T','W','T','F','S'].map((d, i) => (
          <div key={i} className={`cal-dow ${i === 0 ? 'sun' : ''} ${i === 6 ? 'sat' : ''}`}>{d}</div>
        ))}
      </div>
      <div className="cal-grid">
        {(isWeek ? weekViewCells : CAL_MONTH).map((c, i) => {
          if (c.pad) return <div key={i} className="cal-cell muted"/>;
          return (
            <div key={i} className={`cal-cell ${c.today ? 'today' : ''} ${c.muted ? 'muted' : ''}`}>
              <span>{c.d}</span>
              {(c.dots || []).length > 0 && (
                <span className="dots">
                  {(c.dots || []).map((col, j) => (
                    <span key={j} className="dot" style={{ background: col }}/>
                  ))}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---- Daily summary -----------------------------------------------------
function DailySummary({ onTap }) {
  const totalAmount = ACTIVITIES.reduce((s, a) => s + paymentTotal(a), 0);
  const activityCount = ACTIVITIES.filter(a => !a.parent).length;
  const sleep = '6h 50m';

  return (
    <div className="daily-card" onClick={onTap}>
      <div className="row1">
        <div className="left">
          <span className="dot-ind"/>
          <span className="label">DAILY</span>
        </div>
        <span className="pill">起床 06:50 → 翌 01:00</span>
      </div>
      <div className="title">鎌倉旅行1日目 ・ 曇りのち晴れ 21°</div>
      <div className="sub">{DAILY.note}</div>
      <div className="stats">
        <div className="stat">
          <span className="stat-k">ACTIVITIES</span>
          <span className="stat-v">{activityCount}<span className="unit">items</span></span>
        </div>
        <div className="stat">
          <span className="stat-k">SPENT</span>
          <span className="stat-v">¥{totalAmount.toLocaleString('en-US')}</span>
        </div>
        <div className="stat">
          <span className="stat-k">SLEEP</span>
          <span className="stat-v">{sleep}</span>
        </div>
      </div>
    </div>
  );
}

// ---- Bottom nav --------------------------------------------------------
function BottomNav({ active, onChange }) {
  const items = [
    { id: 'daily',    label: 'DAY',    icon: 'sun' },
    { id: 'projects', label: 'PROJ',   icon: 'folder' },
    { id: 'tags',     label: 'TAG',    icon: 'tag' },
    { id: 'graph',    label: 'STAT',   icon: 'graph' },
  ];
  return (
    <nav className="bnav">
      {items.map(it => (
        <div key={it.id} className={`bnav-item ${active === it.id ? 'active' : ''}`} onClick={() => onChange(it.id)}>
          <Icon name={it.icon} size={18} color={active === it.id ? 'var(--proj-kamakura)' : 'var(--ink-4)'}/>
          <span>{it.label}</span>
        </div>
      ))}
    </nav>
  );
}

// ---- Mount -------------------------------------------------------------
function Root() {
  return (
    <IOSDevice statusBar={null}>
      <App/>
    </IOSDevice>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<Root/>);
