// drawer.jsx — Activity drawer (bottom sheet) + complete modal

const { useState: useStateD, useEffect: useEffectD } = React;

function Drawer({ activity, open, onClose, onComplete }) {
  if (!activity) return (
    <>
      <div className={`scrim ${open ? 'open' : ''}`} onClick={onClose}/>
      <div className={`drawer ${open ? 'open' : ''}`}><div className="drawer-grab"/></div>
    </>
  );

  const kind = KIND_STYLES[activity.kind] || KIND_STYLES.rest;
  const iconName = KIND_ICONS[activity.kind] || 'clock';
  const dur = parseTime(activity.end) - parseTime(activity.start);
  const pay = paymentTotal(activity);
  const incomplete = !activity.end;

  // build the 24h dial arc
  const startMin = parseTime(activity.start);
  const endMin = parseTime(activity.end);
  const startA = (startMin / (24 * 60)) * 360 - 90;
  const endA = (endMin / (24 * 60)) * 360 - 90;

  const polar = (a, r) => [50 + r * Math.cos(a * Math.PI / 180), 50 + r * Math.sin(a * Math.PI / 180)];
  const [sx, sy] = polar(startA, 38);
  const [ex, ey] = polar(endA, 38);
  const large = (endA - startA) > 180 ? 1 : 0;
  const arcPath = `M ${sx} ${sy} A 38 38 0 ${large} 1 ${ex} ${ey}`;

  return (
    <>
      <div className={`scrim ${open ? 'open' : ''}`} onClick={onClose}/>
      <div className={`drawer ${open ? 'open' : ''}`}>
        <div className="drawer-grab"/>
        <div className="drawer-scroll">
          <div className="drw-tags">
            <span className="drw-tag kind" style={{ background: kind.color }}>
              <Icon name={iconName} size={11} style={{ marginRight: 3, verticalAlign: '-2px' }}/>
              {kind.label}
            </span>
            {(activity.tags || []).map(t => (
              <span key={t} className="drw-tag">{t}</span>
            ))}
            <span className="drw-tag" style={{
              marginLeft: 'auto',
              background: activity.importance === 'high' ? '#FCE7E1'
                : activity.importance === 'low' ? '#EFEAE0' : '#F2EDE3',
              color: activity.importance === 'high' ? '#B14B2C' : 'var(--ink-3)',
            }}>
              ● {activity.importance === 'high' ? 'High' : activity.importance === 'low' ? 'Low' : 'Med'}
            </span>
          </div>

          <div className="drw-title">{activity.title}</div>

          <div className="drw-time-card">
            <svg className="drw-time-arc" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="38" fill="none" stroke="var(--divider)" strokeWidth="4"/>
              <path d={arcPath} fill="none" stroke={kind.color} strokeWidth="6" strokeLinecap="round"/>
              <circle cx="50" cy="50" r="2" fill="var(--ink-3)"/>
              {/* tick at top (24/0) */}
              <line x1="50" y1="8" x2="50" y2="13" stroke="var(--ink-4)" strokeWidth="1"/>
              <line x1="92" y1="50" x2="87" y2="50" stroke="var(--ink-4)" strokeWidth="1"/>
              <line x1="50" y1="92" x2="50" y2="87" stroke="var(--ink-4)" strokeWidth="1"/>
              <line x1="8" y1="50" x2="13" y2="50" stroke="var(--ink-4)" strokeWidth="1"/>
            </svg>
            <div className="drw-time-info">
              <div className="range">{activity.start} <span style={{ color: 'var(--ink-4)', fontWeight: 700 }}>→</span> {activity.end || 'いま'}</div>
              <div className="dur">経過時間 {fmtDur(dur)} ・ {activity.tags && activity.tags.includes('#またやりたい') ? 'またやりたい' : ''}</div>
            </div>
          </div>

          {activity.note && (
            <div style={{
              fontSize: 13, lineHeight: 1.6, color: 'var(--ink-2)',
              padding: '12px 14px', background: 'var(--surface)',
              border: '1px solid var(--divider)', borderRadius: 14, marginBottom: 10,
              whiteSpace: 'pre-wrap',
            }}>{activity.note}</div>
          )}

          {pay > 0 && (
            <div className="drw-pay">
              <div>
                <div className="lbl">PAYMENT</div>
                <div style={{ fontSize: 12, color: 'var(--ink-3)', fontWeight: 600, marginTop: 2 }}>
                  {activity.payment.items.map(i => i.label).join(' / ')}
                </div>
              </div>
              <div className="amt"><span className="yen">¥</span>{pay.toLocaleString('en-US')}</div>
            </div>
          )}

          {(activity.projects || []).map(pid => {
            const p = PROJECTS[pid];
            if (!p) return null;
            return (
              <div key={pid} className="drw-proj">
                <div className="proj-icon" style={{ background: p.color, width: 26, height: 26, borderRadius: 8, fontSize: 12 }}>{p.icon}</div>
                <div className="nm">{p.name}{p.year && <span style={{ fontFamily: 'var(--font-en)', fontWeight: 700, color: 'var(--ink-4)', marginLeft: 4, fontSize: 11 }}>({p.year})</span>}</div>
                <Icon name="chev-right" size={16} style={{ color: 'var(--ink-4)' }}/>
              </div>
            );
          })}

          <div className="drw-actions">
            {incomplete && (
              <button className="drw-btn complete" onClick={onComplete}>
                <Icon name="check" size={16}/> 完了する
              </button>
            )}
            <button className="drw-btn primary">
              <Icon name="list" size={14}/> 詳細
            </button>
            <button className="drw-btn">
              <Icon name="pencil" size={14}/> 編集
            </button>
            <button className="drw-btn">
              <Icon name="add-next" size={14}/> 次に追加
            </button>
            <button className="drw-btn">
              <Icon name="add-sub" size={14}/> サブを追加
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ---- Complete modal --------------------------------------------------
function CompleteModal({ open, onClose, onConfirm }) {
  const now = new Date();
  const [h, setH] = useStateD(now.getHours());
  const [m, setM] = useStateD(now.getMinutes());

  useEffectD(() => {
    if (open) {
      const n = new Date();
      setH(n.getHours()); setM(n.getMinutes());
    }
  }, [open]);

  const pad = n => String(n).padStart(2, '0');

  return (
    <div className={`modal-wrap ${open ? 'open' : ''}`} onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3>アクティビティを完了</h3>
        <p>終了日時を確認してください。現在時刻がプリセットされています。</p>
        <div className="modal-time">
          {pad(h)}:{pad(m)}
          <div className="sub">TODAY · {now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
          <button className="drw-btn" style={{ flex: 1 }} onClick={() => { setM(Math.max(0, m - 5)); }}>−5分</button>
          <button className="drw-btn" style={{ flex: 1 }} onClick={() => { setM(Math.min(59, m + 5)); }}>+5分</button>
        </div>
        <div className="modal-actions">
          <button className="drw-btn" onClick={onClose}>キャンセル</button>
          <button className="drw-btn primary" onClick={() => onConfirm(`${pad(h)}:${pad(m)}`)}><Icon name="check" size={14}/> 完了</button>
        </div>
      </div>
    </div>
  );
}

window.Drawer = Drawer;
window.CompleteModal = CompleteModal;
