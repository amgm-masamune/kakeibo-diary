// src/Icons.jsx — SVG icon set (no emoji)
// All icons are 24x24 viewBox, currentColor stroke, 1.75 stroke-width.

const _i = {
  fill: 'none', stroke: 'currentColor', strokeWidth: 1.75,
  strokeLinecap: 'round', strokeLinejoin: 'round',
};

function Icon({ size = 16, children, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {..._i}
         style={{ display:'block', flexShrink:0, ...style }}>{children}</svg>
  );
}

// Kind icons
const KIND_ICONS = {
  wake:      (s)=>(<Icon size={s}><circle cx="12" cy="13" r="4"/><path d="M12 4v2M12 20v0M4 13h2M18 13h2M6 7l1.5 1.5M16.5 8.5L18 7"/><path d="M3 19h18"/></Icon>),
  sleep:     (s)=>(<Icon size={s}><path d="M21 13.5A8.5 8.5 0 1 1 10.5 3a7 7 0 0 0 10.5 10.5z"/></Icon>),
  breakfast: (s)=>(<Icon size={s}><path d="M4 15h13a1 1 0 0 0 1-1v-2H4v3z"/><path d="M18 13h2a2 2 0 0 1 0 4h-2"/><path d="M4 15c0 2.5 2 4 4 4h5c2 0 4-1.5 4-4"/><path d="M7 6c0 1.5 1 2 1 3M11 6c0 1.5 1 2 1 3"/></Icon>),
  lunch:     (s)=>(<Icon size={s}><path d="M4 12c0-4 3.5-7 8-7s8 3 8 7"/><path d="M3 12h18"/><path d="M5 16h14M6 19h12"/></Icon>),
  dinner:    (s)=>(<Icon size={s}><path d="M4 13c0-3 3-6 8-6s8 3 8 6"/><path d="M3 13h18l-1.5 4a3 3 0 0 1-3 2h-9a3 3 0 0 1-3-2L3 13z"/><path d="M9 7l1-2M14 7l1-2"/></Icon>),
  eatout:    (s)=>(<Icon size={s}><path d="M5 4v8a2 2 0 0 0 2 2h0v6"/><path d="M9 4v6"/><path d="M5 4v6"/><path d="M17 4c-2 0-3 1.5-3 4v5h2v7h2V4z"/></Icon>),
  cook:      (s)=>(<Icon size={s}><path d="M6 8h12a4 4 0 0 1 4 4v0a2 2 0 0 1-2 2h-1l-1 6H6l-1-6H4a2 2 0 0 1-2-2v0a4 4 0 0 1 4-4z"/><path d="M9 5c0 2 0 2 1 3M13 5c0 2 0 2 1 3"/></Icon>),
  routine:   (s)=>(<Icon size={s}><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 4v5h-5"/></Icon>),
  transit:   (s)=>(<Icon size={s}><path d="M5 5h14v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5z"/><path d="M5 11h14M8 16h0M16 16h0"/><path d="M9 22l-2-2M15 22l2-2"/></Icon>),
  shopping:  (s)=>(<Icon size={s}><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></Icon>),
  sightsee:  (s)=>(<Icon size={s}><path d="M4 20l5-13 4 8 2-3 5 8z"/><circle cx="15" cy="6" r="2"/></Icon>),
  study:     (s)=>(<Icon size={s}><path d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M16 4v3h3"/><path d="M8 11h8M8 14h8M8 17h5"/></Icon>),
  bath:      (s)=>(<Icon size={s}><path d="M3 11h18v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-3z"/><path d="M6 11V6a2 2 0 0 1 2-2h0a2 2 0 0 1 2 2"/><path d="M14 5c.5 1 0 1.5 0 2.5s.5 1.5 0 2.5M17 5c.5 1 0 1.5 0 2.5s.5 1.5 0 2.5M11 5c.5 1 0 1.5 0 2.5s.5 1.5 0 2.5"/></Icon>),
  walk:      (s)=>(<Icon size={s}><circle cx="13" cy="5" r="2"/><path d="M9 21l3-7-3-2 2-5 4 2 3 3"/><path d="M9 12l-3 4"/></Icon>),
  rest:      (s)=>(<Icon size={s}><rect x="5" y="9" width="14" height="2"/><rect x="5" y="9" width="3" height="9"/><rect x="16" y="9" width="3" height="9"/></Icon>),
  lodging:   (s)=>(<Icon size={s}><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></Icon>),
  pay:       (s)=>(<Icon size={s}><path d="M7 7h10M7 11h10M9 7v10M15 7v10M7 15h10"/></Icon>),
};

// Project icons
const PROJECT_ICONS = {
  home:    (s)=>(<Icon size={s}><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></Icon>),
  torii:   (s)=>(<Icon size={s}><path d="M3 6c3 1 15 1 18 0"/><path d="M3 9c3 1 15 1 18 0"/><path d="M6 9v12M18 9v12M8 13h8"/></Icon>),
  sparkle: (s)=>(<Icon size={s}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/></Icon>),
  cap:     (s)=>(<Icon size={s}><path d="M2 10l10-5 10 5-10 5L2 10z"/><path d="M6 12v5c0 1 3 3 6 3s6-2 6-3v-5"/><path d="M20 11v6"/></Icon>),
};

// Action icons
function IconPlus({size=20}) { return (<Icon size={size}><path d="M12 5v14M5 12h14"/></Icon>); }
function IconChevDown({size=16}) { return (<Icon size={size}><polyline points="6 9 12 15 18 9"/></Icon>); }
function IconChevLeft({size=16}) { return (<Icon size={size}><polyline points="15 18 9 12 15 6"/></Icon>); }
function IconChevRight({size=16}) { return (<Icon size={size}><polyline points="9 18 15 12 9 6"/></Icon>); }
function IconClose({size=18}) { return (<Icon size={size}><path d="M6 6l12 12M18 6L6 18"/></Icon>); }
function IconCheck({size=16}) { return (<Icon size={size}><polyline points="20 6 9 17 4 12"/></Icon>); }
function IconEdit({size=18}) { return (<Icon size={size}><path d="M4 20h4l10-10-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></Icon>); }
function IconAddNext({size=18}) { return (<Icon size={size}><path d="M5 6h9M5 12h6M5 18h9"/><circle cx="18.5" cy="18" r="3"/><path d="M18.5 16.5v3M17 18h3"/></Icon>); }
function IconAddChild({size=18}) { return (<Icon size={size}><path d="M5 5v9a3 3 0 0 0 3 3h6"/><circle cx="18.5" cy="18" r="3"/><path d="M18.5 16.5v3M17 18h3"/></Icon>); }
function IconArrowUp({size=18}) { return (<Icon size={size}><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></Icon>); }
function IconArrowDown({size=18}) { return (<Icon size={size}><path d="M12 5v14"/><path d="M6 13l6 6 6-6"/></Icon>); }
function IconIndentR({size=18}) { return (<Icon size={size}><path d="M4 6h16M8 12h12M12 18h8"/></Icon>); }
function IconIndentL({size=18}) { return (<Icon size={size}><path d="M4 6h16M4 12h12M4 18h8"/></Icon>); }
function IconMore({size=18}) { return (<Icon size={size}><circle cx="12" cy="6" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="18" r="1.2"/></Icon>); }
function IconNote({size=14}) { return (<Icon size={size}><path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/></Icon>); }
function IconCalendar({size=16}) { return (<Icon size={size}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></Icon>); }
function IconTag({size=14}) { return (<Icon size={size}><path d="M20 12l-8 8a2 2 0 0 1-2.8 0L3 13.8a2 2 0 0 1 0-2.8L11 3h7a2 2 0 0 1 2 2v7z"/><circle cx="16" cy="8" r="1.2"/></Icon>); }
function IconFolder({size=14}) { return (<Icon size={size}><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></Icon>); }
function IconYen({size=14}) { return (<Icon size={size}><path d="M6 4l6 9 6-9"/><path d="M6 14h12M6 18h12M12 13v7"/></Icon>); }
function IconStack({size=16}) { return (<Icon size={size}><path d="M4 7l8-4 8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4"/><path d="M4 17l8 4 8-4"/></Icon>); }
function IconCog({size=16}) { return (<Icon size={size}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.36.16.66.42.85.74A1.65 1.65 0 0 0 21 10h.09a2 2 0 1 1 0 4H21a1.65 1.65 0 0 0-1.51 1z"/></Icon>); }
function IconList({size=16}) { return (<Icon size={size}><path d="M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h11"/></Icon>); }

function KindIcon({ kindId, size = 16, style }) {
  const fn = KIND_ICONS[kindId];
  if (!fn) return null;
  return <span style={{ display:'inline-flex', ...style }}>{fn(size)}</span>;
}
function ProjectIcon({ name, size = 16, style }) {
  const fn = PROJECT_ICONS[name] || PROJECT_ICONS.sparkle;
  return <span style={{ display:'inline-flex', ...style }}>{fn(size)}</span>;
}

Object.assign(window, {
  Icon, KindIcon, ProjectIcon,
  IconPlus, IconChevDown, IconChevLeft, IconChevRight, IconClose, IconCheck,
  IconEdit, IconAddNext, IconAddChild, IconArrowUp, IconArrowDown,
  IconIndentR, IconIndentL, IconMore,
  IconNote, IconCalendar, IconTag, IconFolder, IconYen,
  IconStack, IconCog, IconList,
});
