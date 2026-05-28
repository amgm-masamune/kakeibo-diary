// src/ActivityCard.jsx
// - Left "kind bar" is a rounded thin rectangle inset 6px from edges (not a border)
// - Title is fontWeight 500
// - Payment is shown as plain monospace text (no color/badge)
// - Multiple kind badges supported

function ActivityCard({ a, onOpen, showImportance, dense = false }) {
  const bg = showImportance ? window.importanceBg(a.importance) : 'var(--surface)';
  const kindId = window.activityKindId(a);
  const barColor = window.kindColor(kindId, 'solid');
  // 子アクティビティ含む合計（親アクティビティでも正しく集計）
  const paymentTotal = window.activityPaymentTotal(a);
  const hasChildren = (a.children || []).length > 0;
  const crossProjects = (a.projectIds || []).slice(1)
    .map(pid => window.projectById(pid)).filter(Boolean);
  const ongoing = a.end == null;

  return (
    <button onClick={() => onOpen?.(a.id)} className="fadeUp" style={{
      width:'100%', textAlign:'left', cursor:'pointer',
      background: bg, border:'1px solid var(--border)',
      borderRadius:'var(--radius-md)',
      padding:'10px 14px 11px 18px',
      boxShadow:'var(--shadow-sm)',
      position:'relative', overflow:'hidden', display:'block',
      transition:'transform var(--duration-fast) var(--ease-out), box-shadow var(--duration-base) var(--ease-out)',
    }}
    onMouseEnter={e=>{
      e.currentTarget.style.boxShadow='var(--shadow-md)';
      e.currentTarget.style.transform='translateY(-1px)';
    }}
    onMouseLeave={e=>{
      e.currentTarget.style.boxShadow='var(--shadow-sm)';
      e.currentTarget.style.transform='none';
    }}>
      {/* inset rounded kind bar (independent rounded rectangle, NOT border) */}
      <span style={{
        position:'absolute', left:6, top:8, bottom:8, width:3,
        background: barColor, borderRadius: 999,
      }}/>

      {/* row 1: time meta + kind badges + (cross-project) + importance */}
      <div style={{
        display:'flex', alignItems:'center', gap:8, flexWrap:'wrap',
        marginBottom: 4,
      }}>
        <span style={{
          fontFamily:'var(--font-mono)', fontSize:11, fontWeight:500,
          color:'var(--text-secondary)', letterSpacing:'.01em',
        }}>
          {window.fmtTime(a.start)}–{a.end != null ? window.fmtTime(a.end) : '…'}
        </span>
        <span style={{ color:'var(--text-tertiary)', fontSize:11 }}>·</span>
        <span style={{ fontSize:11, color:'var(--text-secondary)' }}>
          {window.fmtDuration(a.start, a.end)}
        </span>
        <window.KindBadgeList kindIds={a.kindIds} size="sm"/>
        {crossProjects.map(p => (
          <window.ProjectSubBadge key={p.id} project={p} size="sm"/>
        ))}
        {a.importance === 'high' && (
          <span style={{ marginLeft:'auto' }}>
            <window.ImportancePill level="high"/>
          </span>
        )}
        {ongoing && (
          <span style={{
            marginLeft:'auto', fontSize:10.5, fontWeight:500,
            color:'var(--status-warning)', letterSpacing:'.04em',
          }}>● 進行中</span>
        )}
      </div>

      {/* row 2: title */}
      <h3 style={{
        margin: '2px 0 0',
        fontSize: 14.5, lineHeight: 1.45, fontWeight: 500,
        color:'var(--text-primary)',
        letterSpacing:'.005em',
        display:'-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient:'vertical',
        overflow:'hidden', wordBreak:'break-word',
      }}>{a.title}</h3>

      {/* row 3: note text inline */}
      {a.note && (
        <p style={{
          margin:'6px 0 0',
          fontSize:12, lineHeight:1.6,
          color:'var(--text-secondary)',
          letterSpacing:'.005em',
          overflow:'hidden',
          display:'-webkit-box', WebkitLineClamp:3, WebkitBoxOrient:'vertical',
        }}>{a.note}</p>
      )}

      {/* row 4: payment (親アクティビティは「合計」付き) */}
      {paymentTotal > 0 && (
        <div style={{
          display:'flex', justifyContent:'flex-end', alignItems:'baseline', gap:3,
          marginTop: a.note ? 4 : 6,
        }}>
          {hasChildren && (
            <span style={{ fontSize:9.5, color:'var(--text-tertiary)', letterSpacing:'.06em' }}>
              合計
            </span>
          )}
          <span style={{
            fontSize:11, fontWeight:500,
            color:'var(--text-secondary)',
          }}>¥{paymentTotal.toLocaleString()}</span>
        </div>
      )}
    </button>
  );
}

Object.assign(window, { ActivityCard });
