// icons.jsx — Minimal monochrome icon set for the diary app
// All icons use currentColor and are 1em x 1em by default.

function Icon({ name, size = 16, color = 'currentColor', strokeWidth = 1.8, style }) {
  const s = { width: size, height: size, color, flexShrink: 0, ...style };
  const sw = strokeWidth;
  const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (name) {
    case 'plus':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M12 5v14M5 12h14" {...stroke}/></svg>);
    case 'minus':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M5 12h14" {...stroke}/></svg>);
    case 'chev-down':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M6 9l6 6 6-6" {...stroke}/></svg>);
    case 'chev-right':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M9 6l6 6-6 6" {...stroke}/></svg>);
    case 'chev-left':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M15 6l-6 6 6 6" {...stroke}/></svg>);
    case 'chev-up':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M6 15l6-6 6 6" {...stroke}/></svg>);
    case 'arrow-right':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M5 12h14M13 6l6 6-6 6" {...stroke}/></svg>);
    case 'indent-out':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M11 8l-4 4 4 4M7 12h12M5 4v16" {...stroke}/></svg>);
    case 'indent-in':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M13 8l4 4-4 4M17 12H5M19 4v16" {...stroke}/></svg>);
    case 'level-up':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M12 19V5M5 12l7-7 7 7" {...stroke}/></svg>);
    case 'level-down':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M12 5v14M5 12l7 7 7-7" {...stroke}/></svg>);
    case 'pencil':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M4 20h4l10-10-4-4L4 16v4z" {...stroke}/><path d="M14 6l4 4" {...stroke}/></svg>);
    case 'check':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M5 12l5 5L20 7" {...stroke}/></svg>);
    case 'add-sub':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M5 4v8a4 4 0 0 0 4 4h10M16 12l3 4-3 4" {...stroke}/></svg>);
    case 'add-next':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M5 6h14M5 12h14M5 18h7M17 18h4M19 16v4" {...stroke}/></svg>);
    case 'more':
      return (<svg viewBox="0 0 24 24" style={s}><circle cx="6" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18" cy="12" r="1.6" fill="currentColor"/></svg>);
    case 'home':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1v-9z" {...stroke}/></svg>);
    case 'list':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M4 6h16M4 12h16M4 18h16" {...stroke}/></svg>);
    case 'folder':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" {...stroke}/></svg>);
    case 'tag':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M4 12V5a1 1 0 0 1 1-1h7l8 8-8 8-8-8z" {...stroke}/><circle cx="8" cy="8" r="1.2" fill="currentColor"/></svg>);
    case 'graph':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M4 20V8M10 20V4M16 20v-9M22 20H2" {...stroke}/></svg>);
    case 'search':
      return (<svg viewBox="0 0 24 24" style={s}><circle cx="11" cy="11" r="6" {...stroke}/><path d="M20 20l-4-4" {...stroke}/></svg>);
    case 'sun':
      return (<svg viewBox="0 0 24 24" style={s}><circle cx="12" cy="12" r="4" {...stroke}/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" {...stroke}/></svg>);
    case 'moon':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z" {...stroke}/></svg>);
    case 'cloud':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M7 18a4 4 0 0 1-.6-7.95 6 6 0 0 1 11.7 1.6A4 4 0 0 1 17 18H7z" {...stroke}/></svg>);
    case 'yen':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M6 5l6 8 6-8M6 14h12M6 18h12M12 13v8" {...stroke}/></svg>);
    case 'clock':
      return (<svg viewBox="0 0 24 24" style={s}><circle cx="12" cy="12" r="9" {...stroke}/><path d="M12 7v5l3 2" {...stroke}/></svg>);
    case 'close':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M6 6l12 12M6 18L18 6" {...stroke}/></svg>);
    case 'reply':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M9 14l-5-5 5-5M4 9h9a7 7 0 0 1 7 7v3" {...stroke}/></svg>);
    case 'bowl':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M3 12h18M5 12a7 7 0 0 0 14 0M9 7s.5-2 3-2 3 2 3 2" {...stroke}/></svg>);
    case 'train':
      return (<svg viewBox="0 0 24 24" style={s}><rect x="6" y="3" width="12" height="15" rx="3" {...stroke}/><path d="M6 12h12M9 21l-1 1M16 22l-1-1" {...stroke}/><circle cx="9" cy="15.5" r="0.8" fill="currentColor"/><circle cx="15" cy="15.5" r="0.8" fill="currentColor"/></svg>);
    case 'bath':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M4 11h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3z" {...stroke}/><path d="M7 11V6a2 2 0 0 1 4 0v1M3 11h18M6 21l-1 1M18 21l1 1" {...stroke}/></svg>);
    case 'book':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M4 4h7a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4zM20 4h-3a3 3 0 0 0-3 3v13" {...stroke}/></svg>);
    case 'edit':
      return (<svg viewBox="0 0 24 24" style={s}><path d="M4 20h16M4 16l9-9 4 4-9 9H4v-4z" {...stroke}/></svg>);
    default:
      return null;
  }
}

// Map activity kinds to icons
const KIND_ICONS = {
  meal: 'bowl', morning: 'bowl', lunch: 'bowl', dinner: 'bowl',
  move: 'train',
  pay: 'yen',
  sight: 'sun',
  routine: 'home',
  task: 'edit',
  onsen: 'bath',
  sleep: 'moon',
  rest: 'cloud',
};

window.Icon = Icon;
window.KIND_ICONS = KIND_ICONS;
