// src/components.jsx — shared helpers & small primitives

function fmtTime(mins) {
  if (mins == null) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
function fmtDuration(start, end) {
  if (end == null) return '進行中';
  const d = end - start;
  const h = Math.floor(d / 60);
  const m = d % 60;
  if (h === 0) return `${m}分`;
  if (m === 0) return `${h}時間`;
  return `${h}時間${m}分`;
}
function flattenActivities(list, out=[]) {
  for (const a of list) {
    out.push(a);
    if (a.children) flattenActivities(a.children, out);
  }
  return out;
}
function findActivity(id) {
  return flattenActivities(window.ACTIVITIES).find(a => a.id === id);
}
function findParent(id) {
  function walk(list, parent) {
    for (const a of list) {
      if (a.id === id) return parent;
      if (a.children) {
        const r = walk(a.children, a);
        if (r !== undefined) return r;
      }
    }
    return undefined;
  }
  return walk(window.ACTIVITIES, null);
}
function projectById(id) { return window.PROJECTS.find(p => p.id === id); }

// activity's primary kind color drives its left bar
function activityKindId(a) {
  return (a.kindIds && a.kindIds[0]) || null;
}
function kindColor(kindId, variant='solid') {
  const k = kindId ? window.KINDS[kindId] : null;
  if (!k) {
    if (variant === 'solid') return 'var(--kind-default)';
    return `var(--kind-default-${variant})`;
  }
  if (variant === 'solid') return `var(--kind-${k.color})`;
  return `var(--kind-${k.color}-${variant})`;
}
function projectColor(projectId, variant='solid') {
  const p = projectById(projectId);
  if (!p) return `var(--kind-default${variant==='solid'?'':'-'+variant})`;
  if (variant === 'solid') return `var(--proj-${p.color})`;
  return `var(--proj-${p.color}-${variant})`;
}
function importanceBg(level) {
  // High: 背景なし（バッジのみで表現）
  if (level === 'low') return 'var(--imp-low-bg)';
  return 'var(--surface)';
}
function activityPaymentTotal(a) {
  let sum = (a.payments || []).reduce((s,p)=>s+p.amount, 0);
  if (a.children) for (const c of a.children) sum += activityPaymentTotal(c);
  return sum;
}

// ─── KindBadge: small chip (icon + label) for one 種類 ─────
function KindBadge({ kindId, size='sm' }) {
  if (!kindId) return null;
  const k = window.KINDS[kindId];
  if (!k) return null;
  const padding = size === 'sm' ? '3px 8px 3px 6px' : '4px 10px 4px 7px';
  const fs = size === 'sm' ? 11 : 12;
  const ic = size === 'sm' ? 12 : 13;
  return (
    <span style={{
      display:'inline-flex', alignItems:'center', gap:4,
      background: kindColor(kindId,'soft'),
      color: kindColor(kindId,'text'),
      padding, fontSize: fs, fontWeight:500, borderRadius:6,
      letterSpacing:'.005em', whiteSpace:'nowrap', lineHeight: 1,
    }}>
      <window.KindIcon kindId={kindId} size={ic}/>
      <span>{k.label}</span>
    </span>
  );
}

// ─── KindBadgeList: render 0..n badges with overflow handling ─
function KindBadgeList({ kindIds, size='sm', max=3 }) {
  if (!kindIds || kindIds.length === 0) return null;
  const shown = kindIds.slice(0, max);
  const rest = kindIds.length - shown.length;
  return (
    <>
      {shown.map(id => <KindBadge key={id} kindId={id} size={size}/>)}
      {rest > 0 && (
        <span style={{
          fontSize: size==='sm' ? 10.5 : 11.5, color:'var(--text-tertiary)',
          fontWeight:500,
        }}>+{rest}</span>
      )}
    </>
  );
}

function ImportancePill({ level }) {
  if (level !== 'high') return null;
  return (
    <span style={{
      fontSize:9.5, fontWeight:600, letterSpacing:'.14em',
      color:'#B83A2C', background:'rgba(184,58,44,0.10)',
      padding:'2.5px 7px', borderRadius:6, whiteSpace:'nowrap',
    }}>HIGH</span>
  );
}

function ProjectSubBadge({ project, size='sm' }) {
  if (!project) return null;
  return (
    <span style={{
      display:'inline-flex', alignItems:'center', gap:4,
      background: `var(--proj-${project.color}-soft)`,
      color: `var(--proj-${project.color}-text)`,
      padding: size==='sm' ? '2px 8px 2px 5px' : '3px 9px 3px 6px',
      fontSize: size==='sm' ? 10.5 : 11.5,
      fontWeight: 500,
      borderRadius:6, whiteSpace:'nowrap',
      lineHeight: 1, letterSpacing:'.005em',
    }}>
      <span style={{
        width:8, height:8, borderRadius:2,
        background:`var(--proj-${project.color})`,
        display:'inline-block',
      }}/>
      {project.title}
    </span>
  );
}

Object.assign(window, {
  fmtTime, fmtDuration, flattenActivities, findActivity, findParent, projectById,
  activityKindId, kindColor, projectColor, importanceBg, activityPaymentTotal,
  KindBadge, KindBadgeList, ImportancePill, ProjectSubBadge,
});
