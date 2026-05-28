// src/Pages.jsx — detail pages, list pages, bottom navigation

// ─── Bottom navigation ────────────────────────────────────
function BottomNav({ tab, onChange }) {
  const items = [
    { id:'home',     label:'デイリー',       Icon: window.IconCalendar },
    { id:'projects', label:'プロジェクト',   Icon: window.IconFolder },
    { id:'records',  label:'アクティビティ', Icon: window.IconStack },
    { id:'settings', label:'設定',           Icon: window.IconCog },
  ];
  return (
    <nav style={{
      position:'fixed', left:0, right:0, bottom:0,
      display:'flex', justifyContent:'center',
      paddingBottom: 'max(env(safe-area-inset-bottom), 8px)',
      pointerEvents:'none', zIndex: 20,
    }}>
      <div style={{
        pointerEvents:'auto',
        margin:'0 16px', minWidth: 300, maxWidth: 520, width:'calc(100% - 32px)',
        background:'rgba(255,255,255,0.92)',
        backdropFilter:'blur(20px) saturate(180%)',
        WebkitBackdropFilter:'blur(20px) saturate(180%)',
        border:'1px solid rgba(180,200,220,.5)',
        borderRadius: 18,
        boxShadow:'0 18px 40px rgba(48,80,128,.18), 0 4px 14px rgba(48,80,128,.10)',
        padding: '4px',
        display:'grid', gridTemplateColumns:`repeat(${items.length}, 1fr)`, gap:1,
      }}>
        {items.map(it => {
          const active = tab === it.id;
          return (
            <button key={it.id} onClick={()=>onChange(it.id)} style={{
              border:'none', background:'transparent',
              padding:'5px 2px 4px', borderRadius: 13,
              display:'flex', flexDirection:'column', alignItems:'center', gap:2,
              color: active ? 'var(--accent-600)' : 'var(--text-tertiary)',
              cursor:'pointer',
              transition:'color var(--duration-fast)',
            }}>
              <span style={{
                width:34, height:24, borderRadius:8,
                display:'inline-flex', alignItems:'center', justifyContent:'center',
                background: active ? 'var(--accent-50)' : 'transparent',
                transition:'background var(--duration-fast)',
              }}>
                <it.Icon size={16}/>
              </span>
              <span style={{ fontSize:9.5, fontWeight: active ? 600 : 500,
                letterSpacing:'.02em' }}>{it.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

// ─── Page chrome ──────────────────────────────────────────
function PageHeader({ title, subtitle, onBack, accentColor, right }) {
  return (
    <div style={{
      position:'sticky', top:0, zIndex:5,
      background:'rgba(238,241,245,0.88)',
      backdropFilter:'blur(16px) saturate(180%)',
      WebkitBackdropFilter:'blur(16px) saturate(180%)',
      borderBottom:'1px solid rgba(0,0,0,.06)',
      padding:'10px 16px 10px',
      display:'flex', alignItems:'center', gap:10,
    }}>
      {onBack && (
        <button onClick={onBack} aria-label="戻る" style={{
          width:34, height:34, borderRadius:999, border:'1px solid var(--border)',
          background:'var(--surface)', color:'var(--text-primary)',
          display:'inline-flex', alignItems:'center', justifyContent:'center',
          cursor:'pointer', flexShrink:0,
        }}>
          <window.IconChevLeft size={16}/>
        </button>
      )}
      <div style={{ minWidth:0, flex:1 }}>
        {subtitle && <div style={{
          fontSize:10.5, letterSpacing:'.12em', color: accentColor || 'var(--text-tertiary)',
          fontWeight:500, marginBottom:1,
          overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
        }}>{subtitle}</div>}
        <div style={{
          fontSize:15, fontWeight:500, color:'var(--text-primary)',
          letterSpacing:'.005em', lineHeight:1.25,
          overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
        }}>{title}</div>
      </div>
      {right}
    </div>
  );
}

// ─── Activity Detail Page ─────────────────────────────────
function ActivityDetailPage({ activityId, onBack, onOpenProject, onOpen, onComplete }) {
  const a = window.findActivity(activityId);
  if (!a) return null;
  const parent = window.findParent(activityId);
  const project = a.projectIds?.[0] ? window.projectById(a.projectIds[0]) : null;
  const crossProjects = (a.projectIds || []).slice(1).map(window.projectById).filter(Boolean);
  const paymentTotal = window.activityPaymentTotal(a);
  const ongoing = a.end == null;
  const barColor = window.kindColor(window.activityKindId(a), 'solid');
  const projColor = project ? `var(--proj-${project.color})` : null;

  return (
    <div>
      <PageHeader
        onBack={onBack}
        subtitle="アクティビティ"
        title={a.title}
        right={
          <button style={{
            width:34, height:34, borderRadius:999, border:'1px solid var(--border)',
            background:'var(--surface)', color:'var(--text-secondary)',
            display:'inline-flex', alignItems:'center', justifyContent:'center',
          }}>
            <window.IconEdit size={15}/>
          </button>
        }
      />

      <div style={{ padding:'4px 18px 100px' }}>
        {/* breadcrumb */}
        {(parent || project) && (
          <div style={{
            display:'flex', alignItems:'center', gap:6, flexWrap:'wrap',
            fontSize:11, color:'var(--text-secondary)',
            padding:'14px 0 10px',
          }}>
            {project && (
              <button onClick={()=>onOpenProject(project.id)} style={{
                display:'inline-flex', alignItems:'center', gap:5,
                padding:'3px 9px 3px 6px', borderRadius:999,
                background:`var(--proj-${project.color}-soft)`,
                color:`var(--proj-${project.color}-text)`,
                border:'none', fontSize:11.5, fontWeight:500, cursor:'pointer',
              }}>
                <span style={{ width:8, height:8, borderRadius:2,
                  background:`var(--proj-${project.color})` }}/>
                {project.title}
              </button>
            )}
            {parent && (
              <>
                <window.IconChevRight size={10}/>
                <button onClick={()=>onOpen(parent.id)} style={{
                  background:'transparent', border:'none',
                  fontSize:11.5, fontWeight:500, color:'var(--text-secondary)',
                  cursor:'pointer', padding:0,
                }}>{parent.title}</button>
              </>
            )}
          </div>
        )}

        {/* title hero */}
        <div style={{
          position:'relative', padding:'10px 0 16px',
          borderBottom:'1px solid var(--border)',
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:6, flexWrap:'wrap',
            marginBottom:8,
          }}>
            <window.KindBadgeList kindIds={a.kindIds} size="md" max={6}/>
            {crossProjects.map(p => (
              <window.ProjectSubBadge key={p.id} project={p} size="md"/>
            ))}
            {a.importance === 'high' && <window.ImportancePill level="high"/>}
            {ongoing && (
              <span style={{
                fontSize:10.5, fontWeight:500, color:'var(--status-warning)',
                letterSpacing:'.06em', marginLeft:'auto',
              }}>● 進行中</span>
            )}
          </div>
          <h1 style={{
            margin:0, fontSize:26, fontWeight:500, lineHeight:1.35,
            color:'var(--text-primary)', letterSpacing:'.002em',
          }}>{a.title}</h1>

          {/* time visualization */}
          <div style={{ marginTop:14 }}>
            <window.TimeBar start={a.start} end={a.end} ongoing={ongoing}/>
          </div>
        </div>

        {/* note / body */}
        {a.note && (
          <div style={{
            margin:'16px 0', padding:'14px 16px',
            background:'var(--surface)',
            border:'1px solid var(--border)',
            borderRadius:'var(--radius-md)',
            fontSize:13.5, lineHeight:1.75, color:'var(--text-primary)',
            letterSpacing:'.005em',
          }}>{a.note}</div>
        )}

        {/* payment */}
        {paymentTotal > 0 && (
          <PaymentTable activity={a} total={paymentTotal}/>
        )}

        {/* children timeline */}
        {a.children?.length > 0 && (
          <div style={{ marginTop:20 }}>
            <SectionTitle>子アクティビティ <span style={{
              color:'var(--text-tertiary)', fontWeight:400, marginLeft:6,
            }}>{a.children.length}</span></SectionTitle>
            <div style={{ marginTop:8 }}>
              {a.children.map(c => (
                <div key={c.id} style={{ marginBottom: 8 }}>
                  <window.ActivityCard a={c} onOpen={onOpen} showImportance/>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* action row */}
        {ongoing && (
          <button onClick={()=>onComplete(a.id)} style={{
            marginTop:24, width:'100%', padding:'14px 14px',
            background:'linear-gradient(135deg, var(--accent-500), var(--accent-400))',
            color:'#fff', border:'none',
            borderRadius:'var(--radius-md)',
            fontSize:14, fontWeight:500, letterSpacing:'.04em',
            boxShadow:'var(--shadow-accent)', cursor:'pointer',
            display:'inline-flex', alignItems:'center', justifyContent:'center', gap:6,
          }}>
            <window.IconCheck size={16}/>完了する
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Project Detail Page ─────────────────────────────────
function ProjectDetailPage({ projectId, onBack, onOpen, onOpenProject }) {
  const project = window.projectById(projectId);
  if (!project) return null;
  const children = window.PROJECTS.filter(p => p.parentId === projectId);
  const parent = project.parentId ? window.projectById(project.parentId) : null;

  // gather activities linked to this project (incl. via descendant projects later if needed)
  const allFlat = window.flattenActivities(window.ACTIVITIES);
  const linked = allFlat.filter(a => (a.projectIds || []).includes(projectId));
  const paymentTotal = linked.reduce((s,a) =>
    s + (a.payments||[]).reduce((t,p)=>t+p.amount,0), 0);

  const col = `var(--proj-${project.color})`;
  const soft = `var(--proj-${project.color}-soft)`;
  const text = `var(--proj-${project.color}-text)`;

  return (
    <div>
      <PageHeader onBack={onBack}
        subtitle={parent ? parent.title : 'プロジェクト'}
        title={project.title}
        accentColor={text}
        right={<button style={{
          width:34, height:34, borderRadius:999, border:'1px solid var(--border)',
          background:'var(--surface)', color:'var(--text-secondary)',
          display:'inline-flex', alignItems:'center', justifyContent:'center',
        }}><window.IconEdit size={15}/></button>}/>

      <div style={{ padding:'4px 18px 100px' }}>
        {/* hero */}
        <div style={{
          margin:'14px 0', padding:'18px 18px 20px',
          background: `linear-gradient(180deg, ${soft} 0%, var(--surface) 100%)`,
          border:'1px solid var(--border)',
          borderRadius:'var(--radius-lg)',
          boxShadow:'var(--shadow-sm)',
          position:'relative', overflow:'hidden',
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <span style={{
              width:48, height:48, borderRadius:12,
              background: col, color:'#fff',
              display:'inline-flex', alignItems:'center', justifyContent:'center',
              flexShrink:0,
            }}>
              <window.ProjectIcon name={project.icon} size={24}/>
            </span>
            <div style={{ minWidth:0, flex:1 }}>
              <h1 style={{
                margin:0, fontSize:22, fontWeight:500, color:'var(--text-primary)',
                lineHeight:1.3, letterSpacing:'.005em',
              }}>{project.title}</h1>
              <div style={{
                marginTop:4, display:'flex', gap:10, alignItems:'center',
                fontSize:11, color:'var(--text-secondary)',
              }}>
                <span><span style={{color:'var(--text-primary)', fontWeight:500}}>{linked.length}</span> 件</span>
                <span style={{color:'var(--text-tertiary)'}}>·</span>
                <span style={{ fontFamily:'var(--font-mono)' }}>
                  ¥<span style={{color:'var(--text-primary)', fontWeight:500}}>{paymentTotal.toLocaleString()}</span>
                </span>
              </div>
            </div>
          </div>
          {project.body && (
            <p style={{
              margin:'14px 0 0', fontSize:13, lineHeight:1.7,
              color:'var(--text-primary)', whiteSpace:'pre-wrap',
            }}>{project.body}</p>
          )}
        </div>

        {/* child projects */}
        {children.length > 0 && (
          <div style={{ marginTop:18 }}>
            <SectionTitle>子プロジェクト <span style={{
              color:'var(--text-tertiary)', fontWeight:400, marginLeft:6,
            }}>{children.length}</span></SectionTitle>
            <div style={{ display:'flex', flexDirection:'column', gap:8, marginTop:8 }}>
              {children.map(c => (
                <ProjectListItem key={c.id} project={c}
                  onClick={()=>onOpenProject(c.id)}/>
              ))}
            </div>
          </div>
        )}

        {/* linked activities */}
        {linked.length > 0 && (
          <div style={{ marginTop:20 }}>
            <SectionTitle>アクティビティ <span style={{
              color:'var(--text-tertiary)', fontWeight:400, marginLeft:6,
            }}>{linked.length}</span></SectionTitle>
            <div style={{ marginTop:8 }}>
              {linked.map(a => (
                <div key={a.id} style={{ marginBottom: 8 }}>
                  <window.ActivityCard a={a} onOpen={onOpen} showImportance/>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Project list page (records) ─────────────────────────
function ProjectListPage({ onOpenProject }) {
  // Build a simple tree: roots first
  const roots = window.PROJECTS.filter(p => !p.parentId);
  return (
    <div>
      <PageHeader title="プロジェクト" subtitle="記録の文脈"/>
      <div style={{ padding:'14px 18px 100px' }}>
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {roots.map(p => (
            <ProjectTreeItem key={p.id} project={p} onOpen={onOpenProject}/>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProjectTreeItem({ project, onOpen, depth=0 }) {
  const children = window.PROJECTS.filter(p => p.parentId === project.id);
  const [open, setOpen] = React.useState(true);
  return (
    <div>
      <ProjectListItem project={project} onClick={()=>onOpen(project.id)}
        onToggle={children.length ? ()=>setOpen(o=>!o) : null}
        toggleOpen={open}
        depth={depth}/>
      {open && children.length > 0 && (
        <div style={{ display:'flex', flexDirection:'column', gap:8,
          marginTop: 8, paddingLeft: 18 }}>
          {children.map(c => (
            <ProjectTreeItem key={c.id} project={c} onOpen={onOpen} depth={depth+1}/>
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectListItem({ project, onClick, onToggle, toggleOpen, depth=0 }) {
  const col = `var(--proj-${project.color})`;
  const soft = `var(--proj-${project.color}-soft)`;
  const text = `var(--proj-${project.color}-text)`;
  const allFlat = window.flattenActivities(window.ACTIVITIES);
  const linked = allFlat.filter(a => (a.projectIds || []).includes(project.id));
  const paymentTotal = linked.reduce((s,a) =>
    s + (a.payments||[]).reduce((t,p)=>t+p.amount,0), 0);

  return (
    <div style={{
      background:'var(--surface)',
      border:'1px solid var(--border)',
      borderRadius:'var(--radius-md)',
      boxShadow:'var(--shadow-sm)',
      display:'flex', alignItems:'center', gap:10,
      padding:'12px 12px 12px 14px',
      position:'relative', overflow:'hidden',
    }}>
      <span style={{
        position:'absolute', left:0, top:0, bottom:0, width:4,
        background: col,
      }}/>
      <span style={{
        width:34, height:34, borderRadius:8, flexShrink:0,
        background: soft, color: text,
        display:'inline-flex', alignItems:'center', justifyContent:'center',
        marginLeft: 6,
      }}>
        <window.ProjectIcon name={project.icon} size={18}/>
      </span>
      <button onClick={onClick} style={{
        flex:1, minWidth:0,
        background:'transparent', border:'none', textAlign:'left',
        padding:0, cursor:'pointer',
      }}>
        <div style={{
          fontSize:14, fontWeight:500, color:'var(--text-primary)',
          lineHeight:1.3, letterSpacing:'.005em',
        }}>{project.title}</div>
        <div style={{
          marginTop:2, fontSize:11, color:'var(--text-secondary)',
          display:'flex', alignItems:'center', gap:8,
        }}>
          <span>{linked.length} 件</span>
          {paymentTotal > 0 && (
            <>
              <span style={{ color:'var(--text-tertiary)' }}>·</span>
              <span style={{ fontFamily:'var(--font-mono)' }}>
                ¥{paymentTotal.toLocaleString()}
              </span>
            </>
          )}
        </div>
      </button>
      {onToggle && (
        <button onClick={onToggle} aria-label="子プロジェクトを展開" style={{
          width:30, height:30, borderRadius:8, border:'none',
          background:'transparent', color:'var(--text-secondary)',
          display:'inline-flex', alignItems:'center', justifyContent:'center',
          flexShrink:0, cursor:'pointer',
        }}>
          <span style={{
            display:'inline-flex',
            transform: toggleOpen ? 'rotate(0deg)' : 'rotate(-90deg)',
            transition:'transform var(--duration-base)',
          }}><window.IconChevDown size={14}/></span>
        </button>
      )}
      <window.IconChevRight size={14} style={{ color:'var(--text-tertiary)', flexShrink:0 }}/>
    </div>
  );
}

// ─── Records list page (flat activity stream) ────────────
function RecordsListPage({ onOpen }) {
  const flat = window.flattenActivities(window.ACTIVITIES).filter(a => !a.isEvent);
  // Group by day (we only have one day in sample)
  return (
    <div>
      <PageHeader title="アクティビティ" subtitle="記録一覧"/>
      <div style={{ padding:'14px 18px 100px' }}>
        <div style={{
          fontSize:11, fontWeight:500, color:'var(--text-tertiary)',
          letterSpacing:'.12em', padding:'4px 4px 8px',
          textTransform:'uppercase',
        }}>2026.05.17 · 日</div>
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {flat.map(a => (
            <window.ActivityCard key={a.id} a={a} onOpen={onOpen} showImportance/>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Settings page (stub) ────────────────────────────────
function SettingsPage() {
  return (
    <div>
      <PageHeader title="設定"/>
      <div style={{ padding:'20px 18px', color:'var(--text-secondary)', fontSize:13 }}>
        まだ未実装です。
      </div>
    </div>
  );
}

// ─── shared small bits ───────────────────────────────────
function SectionTitle({ children }) {
  return (
    <h2 style={{
      margin:0, fontSize:11, fontWeight:600, letterSpacing:'.14em',
      color:'var(--text-tertiary)', textTransform:'uppercase',
    }}>{children}</h2>
  );
}

function PaymentTable({ activity, total }) {
  const a = activity;
  // direct payments
  return (
    <div style={{ marginTop:18 }}>
      <SectionTitle>支払い</SectionTitle>
      <div style={{
        marginTop:8,
        background:'var(--surface)', border:'1px solid var(--border)',
        borderRadius:'var(--radius-md)', padding:'10px 14px',
      }}>
        {(a.payments || []).map((p,i)=>(
          <div key={i} style={{
            display:'flex', justifyContent:'space-between', alignItems:'baseline',
            padding:'6px 0',
            borderBottom: i < (a.payments.length-1) ? '1px dashed var(--border)' : 'none',
          }}>
            <span style={{ fontSize:13, color:'var(--text-primary)' }}>{p.label}</span>
            <span style={{ fontFamily:'var(--font-mono)', fontWeight:500,
              color:'var(--text-primary)', fontSize:13.5,
            }}>¥{p.amount.toLocaleString()}</span>
          </div>
        ))}
        {(!a.payments || a.payments.length === 0) && (
          <div style={{ fontSize:12, color:'var(--text-tertiary)', padding:'4px 0' }}>
            子アクティビティの支払いの合計
          </div>
        )}
        <div style={{
          display:'flex', justifyContent:'space-between', alignItems:'baseline',
          paddingTop:8, marginTop:6, borderTop:'1px solid var(--border-strong)',
        }}>
          <span style={{ fontSize:11, fontWeight:500,
            color:'var(--text-secondary)', letterSpacing:'.08em' }}>合計</span>
          <span style={{
            fontFamily:'var(--font-mono)', fontWeight:600, fontSize:16,
            color:'var(--text-primary)',
          }}>¥{total.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Time bar — extracted from Drawer so detail page can reuse ──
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
          fontFamily:'var(--font-mono)', fontSize:14, fontWeight:500,
          color:'var(--text-primary)',
        }}>{window.fmtTime(start)}</span>
        <span style={{ color:'var(--text-tertiary)', fontSize:12 }}>→</span>
        <span style={{
          fontFamily:'var(--font-mono)', fontSize:14, fontWeight:500,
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

Object.assign(window, {
  BottomNav, PageHeader, SectionTitle, PaymentTable, TimeBar,
  ActivityDetailPage, ProjectDetailPage, ProjectListPage, RecordsListPage, SettingsPage,
});
