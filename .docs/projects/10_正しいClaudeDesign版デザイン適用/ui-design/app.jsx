// src/app.jsx — main composition + simple routing

const { useState, useMemo, useEffect } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "showImportance": true,
  "showHourRules": true
}/*EDITMODE-END*/;

function App() {
  const [t, setTweak] = window.useTweaks
    ? window.useTweaks(TWEAK_DEFAULTS)
    : [TWEAK_DEFAULTS, () => {}];

  // Simple route stack: { tab, detail?: { type:'activity'|'project', id } }
  const [tab, setTab] = useState('home');
  const [detail, setDetail] = useState(null);  // { type, id }

  const [openId, setOpenId] = useState(null);             // drawer
  const [selectedDate, setSelectedDate] = useState(window.DAILY.date);
  const [calMode, setCalMode] = useState('week');         // 'week' | 'month'
  const [createOpen, setCreateOpen] = useState(false);
  const [createProject, setCreateProject] = useState('');
  const [createOngoing, setCreateOngoing] = useState(false);

  const openActivityDetail = (id) => { setOpenId(null); setDetail({ type:'activity', id }); };
  const openProjectDetail  = (id) => { setOpenId(null); setDetail({ type:'project',  id }); };
  const goBack = () => setDetail(null);
  const switchTab = (id) => { setDetail(null); setTab(id); };

  const openCreate = (projId = '', isOngoing = false) => {
    setCreateProject(projId);
    setCreateOngoing(isOngoing);
    setCreateOpen(true);
  };

  // ── 選択中の日データを解決し、グローバルを同期 ──────────
  const dayData = window.ALL_DAYS?.[selectedDate];
  const hasDayData = !!dayData;
  if (hasDayData) {
    // Timeline / PrevSleepBlock など window.DAILY を直接読むコンポーネントのために同期
    window.DAILY      = dayData.daily;
    window.ACTIVITIES = dayData.activities;
  }

  // ── Page selection
  let page;
  if (detail) {
    if (detail.type === 'activity') {
      page = <window.ActivityDetailPage activityId={detail.id}
        onBack={goBack} onOpen={openActivityDetail}
        onOpenProject={openProjectDetail}
        onComplete={()=>{}}/>;
    } else {
      page = <window.ProjectDetailPage projectId={detail.id}
        onBack={goBack} onOpen={openActivityDetail}
        onOpenProject={openProjectDetail}/>;
    }
  } else if (tab === 'projects') {
    page = <window.ProjectListPage onOpenProject={openProjectDetail}/>;
  } else if (tab === 'records') {
    page = <window.RecordsListPage onOpen={openActivityDetail}/>;
  } else if (tab === 'settings') {
    page = <window.SettingsPage/>;
  } else {
    page = <DailyPage
      selectedDate={selectedDate} setSelectedDate={setSelectedDate}
      calMode={calMode} setCalMode={setCalMode}
      tweaks={t}
      hasDayData={hasDayData}
      dayData={dayData}
      onOpenActivity={(id)=>setOpenId(id)}
      onAddSub={(pid)=>openCreate(pid)}/>;
  }

  return (
    <div className="app-shell" style={{ position:'relative' }}>
      {page}

      {/* FAB — 右下 */}
      <button onClick={()=>openCreate('')} aria-label="記録を追加" style={{
        position:'fixed',
        right:'max(24px, calc(50vw - 360px))',
        bottom:'calc(env(safe-area-inset-bottom, 0px) + 74px)',
        width:50, height:50, borderRadius:999,
        background:'linear-gradient(135deg, var(--accent-500), var(--accent-400))',
        color:'#fff', border:'none', boxShadow:'var(--shadow-accent)',
        display:'flex', alignItems:'center', justifyContent:'center',
        cursor:'pointer', zIndex:30,
      }}>
        <window.IconPlus size={20}/>
      </button>

      {/* 「続けて記録」ボタン — 中央下部、未完了アクティビティの次を追加 */}
      {tab === 'home' && !detail && hasDayData && (
        <button
          onClick={() => openCreate('', true)}
          aria-label="続けて記録"
          style={{
            position:'fixed',
            left:'50%', transform:'translateX(-50%)',
            bottom:'calc(env(safe-area-inset-bottom, 0px) + 72px)',
            height:42, padding:'0 20px',
            borderRadius:999,
            background:'linear-gradient(135deg, var(--accent-600), var(--accent-500))',
            color:'#fff', border:'none',
            boxShadow:'0 4px 18px rgba(46,143,203,.38), 0 2px 6px rgba(46,143,203,.20)',
            display:'flex', alignItems:'center', justifyContent:'center', gap:7,
            fontSize:13, fontWeight:500, letterSpacing:'.04em',
            cursor:'pointer', zIndex:25, whiteSpace:'nowrap',
          }}>
          <window.IconAddNext size={15}/>
          続けて記録
        </button>
      )}

      {/* Bottom Nav */}
      <window.BottomNav tab={tab} onChange={switchTab}/>

      {/* Drawer */}
      <window.Drawer openId={openId}
        onClose={()=>setOpenId(null)}
        onComplete={()=>setOpenId(null)}
        onOpenDetail={openActivityDetail}/>

      {/* Create sheet */}
      <window.CreateSheet open={createOpen} onClose={()=>setCreateOpen(false)}
        defaultProjectId={createProject}
        showOngoing={createOngoing}/>

      {/* Tweaks */}
      {window.TweaksPanel && (
        <window.TweaksPanel title="Tweaks">
          <window.TweakSection label="表示">
            <window.TweakToggle label="重要度の背景色"
              value={t.showImportance}
              onChange={v=>setTweak('showImportance', v)}/>
            <window.TweakToggle label="時刻の横罫線"
              value={t.showHourRules}
              onChange={v=>setTweak('showHourRules', v)}/>
          </window.TweakSection>
        </window.TweaksPanel>
      )}
    </div>
  );
}

// ─── Daily page (home tab) ────────────────────────────────
function DailyPage({ selectedDate, setSelectedDate, calMode, setCalMode, tweaks,
                     hasDayData, dayData, onOpenActivity, onAddSub }) {
  const activities    = hasDayData ? dayData.activities : [];
  const dailyForDate  = hasDayData ? dayData.daily      : null;

  const flat = useMemo(() => window.flattenActivities(activities), [activities]);
  const totalPay = useMemo(() =>
    flat.reduce((s,a)=> s + (a.payments||[]).reduce((t,p)=>t+p.amount,0), 0)
  , [flat]);
  const visibleEntries = useMemo(() => flat.filter(a=>!a.isEvent).length, [flat]);

  const selectedWeekDay = window.WEEK.find(d => d.date === selectedDate);
  const selectedWeekday = selectedWeekDay?.weekday ||
    ['日','月','火','水','木','金','土'][new Date(selectedDate).getDay()];

  return (
    <div>
      {/* Big daily card — wraps month hero, calendar, daily summary */}
      <div style={{
        margin:'18px 14px 18px',
        background:'rgba(255,255,255,0.96)',
        borderRadius: 22,
        boxShadow:'var(--shadow-card)',
        border:'1px solid rgba(255,255,255,.7)',
        overflow:'hidden',
        backdropFilter:'blur(4px)',
      }}>
        <window.MonthHero year={2026} month={5}
          expanded={calMode==='month'}
          onToggle={()=>setCalMode(m => m==='month'?'week':'month')}
          totalEntries={visibleEntries} totalPay={totalPay}/>
        {calMode === 'month' ? (
          <window.MonthCalendar year={2026} month={5}
            days={window.WEEK} selectedDate={selectedDate}
            onPick={(d)=>{ setSelectedDate(d); setCalMode('week'); }}/>
        ) : (
          <window.WeekStrip days={window.WEEK} selectedDate={selectedDate}
            onPick={(d)=> setSelectedDate(d) }/>
        )}
        {/* Daily summary (only on day-with-data) */}
        {hasDayData && (
          <div style={{
            borderTop:'1px solid var(--border)',
          }}>
            <window.DailySummary daily={dailyForDate} totalPay={totalPay}
              totalActivities={visibleEntries}/>
          </div>
        )}
        {!hasDayData && (
          <div style={{ borderTop:'1px solid var(--border)' }}>
            <window.EmptyDay date={selectedDate} weekday={selectedWeekday}
              onCreate={()=>{}}/>
          </div>
        )}
      </div>

      {/* Timeline (outside the card, full bleed) */}
      {hasDayData && (
        <>
          <window.Timeline activities={activities}
            dailyWakeAt={dailyForDate.wakeAt}
            dailySleepAt={dailyForDate.sleepAt}
            onOpen={onOpenActivity}
            onAddSub={onAddSub}
            showImportance={tweaks.showImportance}
            showHourRules={tweaks.showHourRules}/>

          <div style={{
            padding:'24px 24px 150px', textAlign:'center',
            color:'var(--text-tertiary)', fontSize:11, letterSpacing:'.1em',
          }}>
            <span style={{
              display:'inline-block', padding:'4px 14px',
              border:'1px dashed var(--border-strong)', borderRadius:999,
              fontFamily:'var(--font-mono)',
            }}>· · ·  この日のおわり  · · ·</span>
          </div>
        </>
      )}
      {!hasDayData && <div style={{ height:130 }}/>}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
