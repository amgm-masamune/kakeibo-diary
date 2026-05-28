// src/Header.jsx — month hero, week/month calendar, daily summary, empty day

function MonthHero({ year, month, expanded, onToggle, totalEntries, totalPay }) {
  return (
    <div style={{ padding:'14px 22px 8px', position:'relative' }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'baseline', gap:6 }}>
          <h1 style={{
            margin:0, fontSize:22, lineHeight:1, fontWeight:500,
            color:'var(--text-primary)', letterSpacing:'-.005em',
          }}>{year}<span style={{
            color:'var(--text-tertiary)', fontSize:14, fontWeight:400, margin:'0 6px',
          }}>·</span>{String(month).padStart(2,'0')}<span style={{
            fontSize:13, color:'var(--text-secondary)', marginLeft:3, fontWeight:400,
          }}>月</span></h1>
        </div>
        <button onClick={onToggle} aria-label="カレンダー表示切替" style={{
          width:30, height:30, borderRadius:999, border:'1px solid var(--border)',
          background:'var(--surface)', color:'var(--text-secondary)',
          display:'inline-flex', alignItems:'center', justifyContent:'center',
        }}>
          <span style={{
            display:'inline-flex',
            transform: expanded ? 'rotate(180deg)' : 'none',
            transition:'transform var(--duration-base) var(--ease-out)',
          }}><window.IconChevDown size={14}/></span>
        </button>
      </div>
      <div style={{
        marginTop:4, display:'flex', gap:8, alignItems:'center',
        fontSize:11, color:'var(--text-secondary)',
      }}>
        <span><span style={{color:'var(--text-primary)', fontWeight:500}}>{totalEntries}</span> 件</span>
        <span style={{color:'var(--text-tertiary)'}}>·</span>
        <span style={{ fontFamily:'var(--font-mono)' }}>
          ¥<span style={{color:'var(--accent-700)', fontWeight:500}}>{totalPay.toLocaleString()}</span>
        </span>
      </div>
    </div>
  );
}

// ─── Selected day visual (sky-blue gradient + white text) ──
const SELECTED_BG = 'linear-gradient(150deg, var(--accent-400) 0%, var(--accent-500) 55%, var(--accent-600) 100%)';

function WeekStrip({ days, selectedDate, onPick }) {
  return (
    <div style={{
      display:'grid', gridTemplateColumns:'repeat(7, 1fr)', gap:4,
      padding:'4px 18px 14px',
    }}>
      {days.map(d => {
        const selected = d.date === selectedDate;
        const isSun = d.weekday === '日';
        const isSat = d.weekday === '土';
        const labelColor = selected ? 'rgba(255,255,255,.85)' :
          isSun ? '#C44A3B' : isSat ? 'var(--accent-600)' : 'var(--text-tertiary)';
        return (
          <button key={d.date} onClick={()=>onPick(d.date)} style={{
            padding:'8px 0 9px', borderRadius:12,
            border:'1px solid transparent',
            background: selected ? SELECTED_BG : 'transparent',
            color: selected ? '#fff' : 'var(--text-primary)',
            boxShadow: selected ? '0 6px 16px rgba(46,143,203,.35)' : 'none',
            display:'flex', flexDirection:'column', alignItems:'center', gap:2,
            cursor:'pointer',
            transition:'background var(--duration-fast) var(--ease-out)',
          }}>
            <span style={{
              fontSize:10, fontWeight:500, letterSpacing:'.04em', color: labelColor,
            }}>{d.weekday}</span>
            <span style={{
              fontSize: 17, fontWeight: selected ? 600 : 400, lineHeight:1.1,
              color: selected ? '#fff' : 'var(--text-primary)',
            }}>{d.d}</span>
            <span style={{ display:'flex', gap:2, height:4, marginTop:2 }}>
              {Array.from({length:Math.min(3, d.entries)}).map((_,i)=>(
                <span key={i} style={{
                  width:3.5, height:3.5, borderRadius:999,
                  background: selected ? 'rgba(255,255,255,.85)' : 'var(--text-tertiary)',
                }}/>
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function MonthCalendar({ year, month, days, selectedDate, onPick }) {
  const first = new Date(year, month-1, 1);
  const firstDow = first.getDay();
  const totalDays = new Date(year, month, 0).getDate();
  const cells = [];
  for (let i=0;i<firstDow;i++) cells.push(null);
  for (let d=1; d<=totalDays; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const entriesByDay = {};
  days.forEach(d => { entriesByDay[d.d] = d.entries; });
  const headers = ['日','月','火','水','木','金','土'];
  return (
    <div style={{ padding:'4px 18px 14px' }}>
      <div style={{
        display:'grid', gridTemplateColumns:'repeat(7,1fr)', marginBottom:4,
      }}>
        {headers.map((h,i)=>(
          <div key={h} style={{
            fontSize:10, fontWeight:500, letterSpacing:'.06em', textAlign:'center',
            color: i===0?'#C44A3B':i===6?'var(--accent-600)':'var(--text-tertiary)',
            paddingBottom:4,
          }}>{h}</div>
        ))}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:3 }}>
        {cells.map((d,i)=>{
          if (d == null) return <div key={i} style={{ height:38 }}/>;
          const date = `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
          const selected = date === selectedDate;
          const entries = entriesByDay[d] || 0;
          return (
            <button key={i} onClick={()=>onPick(date)} style={{
              height:38, borderRadius:10,
              border:'1px solid transparent',
              background: selected ? SELECTED_BG : 'transparent',
              color: selected ? '#fff' : 'var(--text-primary)',
              boxShadow: selected ? '0 6px 14px rgba(46,143,203,.30)' : 'none',
              display:'flex', flexDirection:'column', alignItems:'center',
              justifyContent:'center', gap:2, padding:0, cursor:'pointer',
            }}>
              <span style={{
                fontSize:13, fontWeight: selected ? 600 : 400, lineHeight:1,
                color: selected ? '#fff' : 'var(--text-primary)',
              }}>{d}</span>
              {entries>0 && (
                <span style={{
                  width: Math.min(14, 4+entries*2), height:2.5, borderRadius:999,
                  background: selected ? 'rgba(255,255,255,.9)' : 'var(--accent-300)',
                }}/>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── daily summary — text block (no card; card is the wrapper) ──
function DailySummary({ daily, totalPay, totalActivities }) {
  if (!daily) return null;
  return (
    <section style={{ padding:'8px 22px 18px' }}>
      <div style={{ display:'flex', alignItems:'flex-end', gap:14, flexWrap:'wrap' }}>
        <h2 style={{
          margin:0, fontSize:44, lineHeight:1, fontWeight:300,
          color:'var(--text-primary)', letterSpacing:'-.02em',
          fontFeatureSettings:'"tnum" 1',
        }}>{Number(daily.date.slice(-2))}</h2>
        <div style={{ display:'flex', flexDirection:'column', gap:2, marginBottom:6 }}>
          <span style={{
            fontSize:12, letterSpacing:'.06em', fontWeight:500, color:'#C44A3B',
          }}>{daily.weekday}曜日</span>
          <span style={{
            fontFamily:'var(--font-mono)', fontSize:11,
            color:'var(--text-tertiary)',
          }}>{daily.date}</span>
        </div>
        <span style={{
          marginLeft:'auto', marginBottom:8,
          fontSize:11, fontWeight:500,
          color:'var(--accent-700)', background:'var(--accent-50)',
          padding:'3px 10px', borderRadius:999,
        }}>鎌倉旅行 1日目</span>
      </div>

      <p style={{
        margin:'12px 0 12px',
        fontSize:14, lineHeight:1.8, color:'var(--text-primary)',
        whiteSpace:'pre-wrap', letterSpacing:'.005em',
        maxWidth: 640,
      }}>{daily.body}</p>

      <div style={{
        display:'flex', alignItems:'center', gap:12, flexWrap:'wrap',
        fontSize:11.5, color:'var(--text-secondary)',
        paddingTop:8, borderTop:'1px dashed var(--border)',
      }}>
        <span style={{ display:'inline-flex', alignItems:'center', gap:5 }}>
          <span style={{ display:'inline-flex', color:'var(--kind-event-wake)' }}>
            <window.KindIcon kindId="wake" size={13}/>
          </span>
          <span style={{ fontFamily:'var(--font-mono)' }}>{window.fmtTime(daily.wakeAt)}</span>
          <span style={{ color:'var(--text-tertiary)' }}>起床</span>
        </span>
        <span style={{ color:'var(--text-tertiary)' }}>→</span>
        <span style={{ display:'inline-flex', alignItems:'center', gap:5 }}>
          <span style={{ display:'inline-flex', color:'var(--kind-event-sleep)' }}>
            <window.KindIcon kindId="sleep" size={13}/>
          </span>
          <span style={{ fontFamily:'var(--font-mono)' }}>{window.fmtTime(daily.sleepAt)}</span>
          <span style={{ color:'var(--text-tertiary)' }}>就寝</span>
        </span>
        <span style={{ color:'var(--text-tertiary)' }}>·</span>
        <span style={{ display:'inline-flex', alignItems:'center', gap:4,
          fontFamily:'var(--font-mono)', color:'var(--text-primary)', fontWeight:500,
        }}>
          <window.IconYen size={11}/>{totalPay.toLocaleString()}
        </span>
      </div>
    </section>
  );
}

function EmptyDay({ date, weekday, onCreate }) {
  return (
    <div style={{
      margin:'18px 0 0',
      padding:'42px 18px',
      textAlign:'center',
    }}>
      <div style={{
        width:44, height:44, borderRadius:10,
        background:'var(--surface-sunken)', color:'var(--text-secondary)',
        display:'inline-flex', alignItems:'center', justifyContent:'center',
        marginBottom:14,
      }}>
        <window.IconCalendar size={20}/>
      </div>
      <div style={{
        fontSize:16, fontWeight:500, color:'var(--text-primary)', marginBottom:4,
      }}>{date.slice(5).replace('-','/')} ({weekday})</div>
      <div style={{ fontSize:12.5, color:'var(--text-secondary)', marginBottom:20,
        lineHeight:1.6,
      }}>この日の記録はまだありません。<br/>最初のアクティビティを残してみよう。</div>
      <button onClick={onCreate} style={{
        padding:'10px 22px', borderRadius:999,
        background:'linear-gradient(135deg, var(--accent-500), var(--accent-400))',
        color:'#fff', border:'none', boxShadow:'var(--shadow-accent)',
        fontSize:13, fontWeight:500, letterSpacing:'.04em',
        display:'inline-flex', alignItems:'center', gap:6,
      }}>
        <window.IconPlus size={16}/>記録を始める
      </button>
    </div>
  );
}

Object.assign(window, { MonthHero, WeekStrip, MonthCalendar, DailySummary, EmptyDay });
