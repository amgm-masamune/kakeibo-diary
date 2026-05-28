// src/Drawer.jsx — bottom-sheet activity drawer + create sheet

// ─── Generic bottom sheet shell ───────────────────────────
function Sheet({ open, onClose, children, title, maxHeight = '82vh' }) {
  return (
    <div style={{
      position:'fixed', inset:0,
      pointerEvents: open ? 'auto' : 'none',
      zIndex: 50,
    }}>
      <div onClick={onClose} style={{
        position:'absolute', inset:0,
        background: open ? 'rgba(18,24,38,0.36)' : 'transparent',
        backdropFilter: open ? 'blur(8px)' : 'none',
        WebkitBackdropFilter: open ? 'blur(8px)' : 'none',
        transition:'background var(--duration-base) var(--ease-out)',
      }}/>
      <div style={{
        position:'absolute', left:0, right:0, bottom:0,
        margin:'0 auto', maxWidth: 720,
        background:'var(--surface-elevated)',
        borderRadius:'24px 24px 0 0',
        boxShadow:'var(--shadow-lg)',
        paddingTop:8, paddingBottom: 28,
        transform: open ? 'translateY(0)' : 'translateY(110%)',
        transition:'transform var(--duration-slow) var(--ease-out)',
        maxHeight,
        overflowY:'auto',
      }}>
        <div style={{
          width:36, height:4, borderRadius:999, background:'var(--border-strong)',
          margin:'4px auto 8px',
        }}/>
        {title && (
          <div style={{
            display:'flex', alignItems:'center', justifyContent:'space-between',
            padding:'4px 18px 8px',
          }}>
            <h2 style={{ margin:0, fontSize:16, fontWeight:700,
              color:'var(--text-primary)', letterSpacing:'.005em',
            }}>{title}</h2>
            <button onClick={onClose} style={{
              width:32, height:32, borderRadius:999, border:'none',
              background:'var(--surface-sunken)', color:'var(--text-secondary)',
              display:'inline-flex', alignItems:'center', justifyContent:'center',
            }}>
              <window.IconClose size={16}/>
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

// ─── Activity Drawer ──────────────────────────────────────
function Drawer({ openId, onClose, onComplete, onOpenDetail }) {
  const a = openId ? window.findActivity(openId) : null;
  const open = !!openId;

  if (!open || !a) return <Sheet open={false} onClose={onClose}/>;

  const project = a.projectIds?.[0] ? window.projectById(a.projectIds[0]) : null;
  const crossProjects = (a.projectIds || []).slice(1).map(window.projectById).filter(Boolean);
  const paymentTotal = (a.payments || []).reduce((s,p)=>s + p.amount, 0);
  const ongoing = a.end == null;
  const barColor = window.kindColor(window.activityKindId(a), 'solid');

  return (
    <Sheet open={open} onClose={onClose}>
      <div style={{
        height:6, background: barColor, marginBottom:12,
      }}/>

      <div style={{ padding:'0 18px' }}>
        {/* badges row */}
        <div style={{
          display:'flex', alignItems:'center', gap:6, flexWrap:'wrap',
          marginBottom: 8,
        }}>
          <window.KindBadgeList kindIds={a.kindIds} size="md" max={5}/>
          {project && <window.ProjectSubBadge project={project} size="md"/>}
          {crossProjects.map(p => (
            <window.ProjectSubBadge key={p.id} project={p} size="md"/>
          ))}
          {a.importance === 'high' && (
            <span style={{ marginLeft:'auto' }}>
              <window.ImportancePill level="high"/>
            </span>
          )}
        </div>

        {/* title */}
        <h2 style={{
          margin:'2px 0 8px', fontSize:21, fontWeight:700, lineHeight:1.32,
          color:'var(--text-primary)', letterSpacing:'.005em',
        }}>{a.title}</h2>

        {/* time visualization */}
        <TimeBar start={a.start} end={a.end} ongoing={ongoing}/>

        {/* note */}
        {a.note && (
          <div style={{
            marginTop:12, padding:'10px 12px',
            background:'var(--surface-sunken)', borderRadius:'var(--radius-md)',
            fontSize:13, lineHeight:1.65, color:'var(--text-primary)',
            letterSpacing:'.005em',
          }}>{a.note}</div>
        )}

        {/* payment summary */}
        {paymentTotal > 0 && (
          <div style={{ marginTop: 12 }}>
            <div style={{
              fontSize:10, fontWeight:600, letterSpacing:'.14em',
              color:'var(--text-tertiary)', marginBottom:6,
            }}>支払い</div>
            <div style={{
              background:'var(--surface-sunken)',
              border:'1px solid var(--border)',
              borderRadius:'var(--radius-md)', padding:'8px 12px',
            }}>
              {a.payments.map((p,i)=>(
                <div key={i} style={{
                  display:'flex', justifyContent:'space-between', alignItems:'baseline',
                  padding:'4px 0',
                  borderBottom: i < a.payments.length-1 ? '1px dashed var(--border)' : 'none',
                }}>
                  <span style={{ fontSize:13, color:'var(--text-primary)', fontWeight:500 }}>{p.label}</span>
                  <span style={{
                    fontFamily:'var(--font-mono)', fontWeight:500,
                    color:'var(--text-primary)', fontSize:13,
                  }}>¥{p.amount.toLocaleString()}</span>
                </div>
              ))}
              <div style={{
                display:'flex', justifyContent:'space-between', alignItems:'baseline',
                paddingTop:6, marginTop:4, borderTop:'1px solid var(--border-strong)',
              }}>
                <span style={{ fontSize:11, fontWeight:500,
                  color:'var(--text-secondary)', letterSpacing:'.08em' }}>合計</span>
                <span style={{
                  fontFamily:'var(--font-mono)', fontWeight:600, fontSize:15,
                  color:'var(--text-primary)',
                }}>¥{paymentTotal.toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}

        {/* tags placeholder */}
        {(a.tags?.length || 0) === 0 ? null : (
          <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginTop:12 }}>
            {a.tags.map(t => (
              <span key={t} style={{
                fontSize:11, padding:'3px 9px', borderRadius:999,
                background:'var(--surface-sunken)', color:'var(--text-secondary)',
                display:'inline-flex', alignItems:'center', gap:3,
              }}>
                <window.IconTag size={10}/>{t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* SNS-like action row */}
      <div style={{
        display:'flex', justifyContent:'space-between',
        padding:'14px 12px 6px', margin:'14px 6px 0',
        borderTop:'1px solid var(--border)',
      }}>
        <ActionBtn icon={<window.IconAddNext size={18}/>} label="次に追加"/>
        <ActionBtn icon={<window.IconAddChild size={18}/>} label="子を追加"/>
        <ActionBtn icon={<window.IconArrowUp size={18}/>} label="上へ"/>
        <ActionBtn icon={<window.IconArrowDown size={18}/>} label="下へ"/>
        <ActionBtn icon={<window.IconEdit size={18}/>} label="編集"/>
      </div>

      {/* primary actions */}
      <div style={{
        display:'flex', gap:8, padding:'10px 18px 4px',
      }}>
        {ongoing && (
          <button onClick={() => onComplete?.(a.id)} style={{
            flex:1, padding:'12px 14px',
            background:'linear-gradient(135deg, var(--accent-500), var(--accent-400))',
            color:'#fff', border:'none',
            borderRadius:'var(--radius-md)',
            fontSize:13.5, fontWeight:700, letterSpacing:'.04em',
            boxShadow:'var(--shadow-accent)', cursor:'pointer',
            display:'inline-flex', alignItems:'center', justifyContent:'center', gap:6,
          }}>
            <window.IconCheck size={15}/>完了する
          </button>
        )}
        <button onClick={() => onOpenDetail?.(a.id)} style={{
          flex:1, padding:'12px 14px',
          background:'transparent',
          color:'var(--accent-700)',
          border:'1.5px solid var(--accent-300)',
          borderRadius:'var(--radius-md)',
          fontSize:13.5, fontWeight:500, cursor:'pointer',
          display:'inline-flex', alignItems:'center', justifyContent:'center', gap:6,
        }}>
          詳細を開く<window.IconChevRight size={14}/>
        </button>
      </div>
    </Sheet>
  );
}

function ActionBtn({ icon, label }) {
  return (
    <button style={{
      display:'flex', flexDirection:'column', alignItems:'center', gap:5,
      padding:'4px 6px', border:'none', background:'transparent',
      color:'var(--text-secondary)', cursor:'pointer', minWidth:54,
    }}>
      <span style={{
        width:38, height:38, borderRadius:12,
        background:'var(--surface-sunken)', color:'var(--accent-700)',
        display:'inline-flex', alignItems:'center', justifyContent:'center',
      }}>{icon}</span>
      <span style={{ fontSize:10, fontWeight:500 }}>{label}</span>
    </button>
  );
}

// ─── time bar visualization ───────────────────────────────
function TimeBar({ start, end, ongoing }) {
  const FULL = 30 * 60;
  const left = (start / FULL) * 100;
  const right = ((end ?? start+30) / FULL) * 100;
  const tickHours = [0, 6, 12, 18, 24];
  return (
    <div>
      <div style={{
        display:'flex', alignItems:'baseline', gap:8, marginBottom:8,
      }}>
        <span style={{
          fontFamily:'var(--font-mono)', fontSize:13.5, fontWeight:700,
          color:'var(--text-primary)',
        }}>{window.fmtTime(start)}</span>
        <span style={{ color:'var(--text-tertiary)', fontSize:12 }}>→</span>
        <span style={{
          fontFamily:'var(--font-mono)', fontSize:13.5, fontWeight:700,
          color: ongoing ? 'var(--status-warning)' : 'var(--text-primary)',
        }}>{end != null ? window.fmtTime(end) : '進行中'}</span>
        <span style={{ marginLeft:'auto', fontSize:11.5,
          color:'var(--text-secondary)', fontWeight:500 }}>
          {window.fmtDuration(start, end)}
        </span>
      </div>
      <div style={{
        position:'relative', height:16,
        background:'var(--surface-sunken)', borderRadius:999, overflow:'hidden',
      }}>
        <span style={{
          position:'absolute', top:0, bottom:0,
          left: `${left}%`, width: `${Math.max(2, right - left)}%`,
          background:'linear-gradient(135deg, var(--accent-500), var(--accent-400))',
          borderRadius:999,
        }}/>
        {tickHours.map(h=>{
          const x = (h*60/FULL)*100;
          return (
            <span key={h} style={{
              position:'absolute', left:`${x}%`, top:0, bottom:0,
              width:1, background:'rgba(0,0,0,0.06)',
            }}/>
          );
        })}
      </div>
      <div style={{
        display:'flex', justifyContent:'space-between', marginTop:4,
        fontFamily:'var(--font-mono)', fontSize:9.5, color:'var(--text-tertiary)',
      }}>
        {tickHours.map(h=>(<span key={h}>{String(h).padStart(2,'0')}</span>))}
      </div>
    </div>
  );
}

// ─── Create-activity sheet (FAB target) ───────────────────
function CreateSheet({ open, onClose, defaultProjectId, showOngoing = false }) {
  const [title, setTitle]         = React.useState('');
  const [kindId, setKindId]       = React.useState('');
  const [importance, setImportance] = React.useState('med');
  const [projectId, setProjectId] = React.useState(defaultProjectId || '');
  const [start, setStart]         = React.useState('');
  const [end, setEnd]             = React.useState('');
  const [ongoingId, setOngoingId] = React.useState('');

  // シートが開くたびに状態をリセット
  React.useEffect(() => {
    if (open) {
      setTitle('');
      setKindId('');
      setImportance('med');
      setProjectId(defaultProjectId || '');
      setStart(window.fmtTime(window.DAILY.wakeAt + 60));
      setEnd('');
      setOngoingId('');
    }
  }, [open]);

  // defaultProjectId が外から変わったとき反映（リセット後も対応）
  React.useEffect(() => {
    if (defaultProjectId) setProjectId(defaultProjectId);
  }, [defaultProjectId]);

  // 続けているアクティビティを選択したらプロジェクトを同期
  React.useEffect(() => {
    if (ongoingId) {
      const a = window.findActivity(ongoingId);
      if (a?.projectIds?.[0]) setProjectId(a.projectIds[0]);
    }
  }, [ongoingId]);

  // 現在進行中のアクティビティ一覧（end == null かつ isEvent でない）
  const ongoingActivities = React.useMemo(() =>
    window.flattenActivities(window.ACTIVITIES)
      .filter(a => !a.isEvent && a.end == null),
  [open]);

  const handleSubmit = () => {
    // prototype: don't persist, just close
    onClose();
  };

  const kindEntries = Object.entries(window.KINDS).filter(([id])=>!['wake','sleep'].includes(id));

  return (
    <Sheet open={open} onClose={onClose} title="アクティビティを追加" maxHeight="88%">
      <div style={{ padding:'8px 18px 0' }}>

        {/* ── 続けているアクティビティ（showOngoing=true の時のみ表示） ── */}
        {showOngoing && (
          <div style={{ marginBottom: 16 }}>
            <FormLabel>
              続けているアクティビティ
              <span style={{
                fontWeight: 400, color: 'var(--text-tertiary)',
                fontSize: 10, letterSpacing: '.04em', marginLeft: 6,
              }}>この次として追加</span>
            </FormLabel>
            {ongoingActivities.length > 0 ? (
              <div style={{ position: 'relative' }}>
                <select
                  value={ongoingId}
                  onChange={e => setOngoingId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '11px 36px 11px 12px',
                    border: `1.5px solid ${ongoingId ? 'var(--accent-400)' : 'var(--border-strong)'}`,
                    borderRadius: 'var(--radius-md)',
                    fontSize: 13.5, fontFamily: 'inherit',
                    background: ongoingId ? 'var(--accent-50)' : 'var(--surface)',
                    color: ongoingId ? 'var(--accent-700)' : 'var(--text-tertiary)',
                    appearance: 'none', WebkitAppearance: 'none',
                    outline: 'none', cursor: 'pointer',
                    transition: 'border-color var(--duration-fast), background var(--duration-fast)',
                  }}
                >
                  <option value="">選択なし（新規）</option>
                  {ongoingActivities.map(a => {
                    const proj = a.projectIds?.[0] ? window.projectById(a.projectIds[0]) : null;
                    const prefix = proj ? `[${proj.title}]  ` : '';
                    return (
                      <option key={a.id} value={a.id}>{prefix}{a.title}</option>
                    );
                  })}
                </select>
                <span style={{
                  position: 'absolute', right: 12, top: '50%',
                  transform: 'translateY(-50%)',
                  pointerEvents: 'none', color: 'var(--text-tertiary)',
                  display: 'inline-flex', alignItems: 'center',
                }}>
                  <window.IconChevDown size={14} />
                </span>
              </div>
            ) : (
              <div style={{
                padding: '11px 12px',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                fontSize: 13, color: 'var(--text-tertiary)',
                background: 'var(--surface-sunken)',
              }}>
                現在進行中のアクティビティはありません
              </div>
            )}
            <div style={{
              marginTop: 12, height: 1, background: 'var(--border)',
            }} />
          </div>
        )}

        {/* title */}
        <FormLabel>タイトル</FormLabel>
        <input value={title} onChange={e=>setTitle(e.target.value)}
          placeholder="例: 鎌倉駅前商店街を観光"
          style={{
            width:'100%', padding:'11px 12px',
            border:'1px solid var(--border-strong)', borderRadius:'var(--radius-md)',
            fontSize:15, fontFamily:'inherit', background:'var(--surface)',
            outline:'none',
          }}/>

        {/* time */}
        <div style={{ display:'flex', gap:8, marginTop:14 }}>
          <div style={{ flex:1 }}>
            <FormLabel>開始</FormLabel>
            <TimeInput value={start} onChange={setStart}/>
          </div>
          <div style={{ flex:1 }}>
            <FormLabel>終了 <span style={{
              fontWeight:400, color:'var(--text-tertiary)', fontSize:10,
              marginLeft:4,
            }}>未指定で「進行中」</span></FormLabel>
            <TimeInput value={end} onChange={setEnd} placeholder="--:--"/>
          </div>
        </div>

        {/* importance */}
        <FormLabel style={{ marginTop:14 }}>重要度</FormLabel>
        <div style={{ display:'flex', gap:6 }}>
          {[
            { id:'low', label:'Low', color:'var(--text-secondary)', bg:'var(--imp-low-bg)' },
            { id:'med', label:'Medium', color:'var(--text-primary)', bg:'var(--surface)' },
            { id:'high', label:'High', color:'#B83A2C', bg:'var(--imp-high-bg)' },
          ].map(opt => (
            <button key={opt.id} onClick={()=>setImportance(opt.id)}
              style={{
              flex:1, padding:'8px 0',
              borderRadius:'var(--radius-md)',
              border: importance===opt.id ? `1.5px solid var(--accent-500)` : '1px solid var(--border)',
              background: importance===opt.id ? 'var(--accent-50)' : opt.bg,
              color: opt.color, fontSize:12.5, fontWeight:600,
              letterSpacing:'.04em',
            }}>{opt.label}</button>
          ))}
        </div>

        {/* project */}
        <FormLabel style={{ marginTop:14 }}>プロジェクト</FormLabel>
        <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
          {window.PROJECTS.map(p => {
            const selected = projectId === p.id;
            return (
              <button key={p.id} onClick={()=>setProjectId(selected ? '' : p.id)}
                style={{
                display:'inline-flex', alignItems:'center', gap:5,
                padding:'6px 11px 6px 9px', borderRadius:999,
                background: selected ? `var(--proj-${p.color}-soft)` : 'var(--surface)',
                border: `1.5px solid ${selected ? `var(--proj-${p.color})` : 'var(--border)'}`,
                color: selected ? `var(--proj-${p.color}-text)` : 'var(--text-secondary)',
                fontSize:12, fontWeight:600,
              }}>
                <span style={{
                  width:9, height:9, borderRadius:3,
                  background:`var(--proj-${p.color})`,
                }}/>
                {p.title}
              </button>
            );
          })}
        </div>

        {/* kind */}
        <FormLabel style={{ marginTop:14 }}>種類</FormLabel>
        <div style={{
          display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:6,
        }}>
          {kindEntries.map(([id, k]) => {
            const selected = kindId === id;
            return (
              <button key={id} onClick={()=>setKindId(selected ? '' : id)} style={{
                padding:'9px 4px',
                borderRadius:12,
                border: selected ? '1.5px solid var(--accent-500)' : '1px solid var(--border)',
                background: selected ? `var(--kind-${k.color}-soft)` : 'var(--surface)',
                color: `var(--kind-${k.color}-text)`,
                display:'flex', flexDirection:'column', alignItems:'center', gap:4,
                fontSize:10.5, fontWeight:600,
              }}>
                <window.KindIcon kindId={id} size={18}/>
                <span>{k.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* CTAs */}
      <div style={{
        display:'flex', gap:8, padding:'18px 18px 4px', marginTop: 12,
        borderTop:'1px solid var(--border)',
      }}>
        <button onClick={onClose} style={{
          flex:1, padding:'12px 14px',
          background:'transparent', color:'var(--text-secondary)',
          border:'1.5px solid var(--border-strong)', borderRadius:'var(--radius-md)',
          fontSize:13.5, fontWeight:700,
        }}>キャンセル</button>
        <button onClick={handleSubmit} style={{
          flex:2, padding:'12px 14px',
          background:'linear-gradient(135deg, var(--accent-500), var(--accent-400))',
          color:'#fff', border:'none',
          borderRadius:'var(--radius-md)',
          fontSize:13.5, fontWeight:700, letterSpacing:'.04em',
          boxShadow:'var(--shadow-accent)',
          display:'inline-flex', alignItems:'center', justifyContent:'center', gap:6,
        }}>
          <window.IconPlus size={16}/>記録する
        </button>
      </div>
    </Sheet>
  );
}

function FormLabel({ children, style }) {
  return <div style={{
    fontSize:10.5, fontWeight:700, letterSpacing:'.12em',
    color:'var(--text-tertiary)', marginBottom:6,
    ...style,
  }}>{children}</div>;
}

function TimeInput({ value, onChange, placeholder='--:--' }) {
  return (
    <input value={value} onChange={e=>onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        width:'100%', padding:'10px 12px',
        border:'1px solid var(--border-strong)', borderRadius:'var(--radius-md)',
        fontFamily:'var(--font-mono)', fontSize:14, fontWeight:600,
        background:'var(--surface)', textAlign:'center',
        outline:'none',
      }}/>
  );
}

Object.assign(window, { Sheet, Drawer, CreateSheet });
