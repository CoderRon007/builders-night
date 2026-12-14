const I = ({ d, size = 18, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    {d}
  </svg>
);
export const Sun = (p) => <I {...p} d={<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>} />;
export const Moon = (p) => <I {...p} d={<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />} />;
export const Monitor = (p) => <I {...p} d={<><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /></>} />;
export const Up = (p) => <I {...p} d={<path d="m18 15-6-6-6 6" />} />;
export const Down = (p) => <I {...p} d={<path d="m6 9 6 6 6-6" />} />;
export const Top = (p) => <I {...p} d={<><path d="M5 4h14" /><path d="m18 14-6-6-6 6M12 8v13" /></>} />;
export const Play = (p) => <I {...p} d={<path d="M7 4v16l13-8z" />} />;
export const Next = (p) => <I {...p} d={<><path d="M5 4v16l11-8z" /><path d="M19 5v14" /></>} />;
export const Check = (p) => <I {...p} d={<path d="M20 6 9 17l-5-5" />} />;
export const X = (p) => <I {...p} d={<path d="M18 6 6 18M6 6l12 12" />} />;
export const Edit = (p) => <I {...p} d={<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>} />;
export const Swap = (p) => <I {...p} d={<><path d="m8 3-4 4 4 4" /><path d="M4 7h16" /><path d="m16 21 4-4-4-4" /><path d="M20 17H4" /></>} />;
export const Undo = (p) => <I {...p} d={<><path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-15-6.7L3 13" /></>} />;
export const Trash = (p) => <I {...p} d={<><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /></>} />;
export const Plus = (p) => <I {...p} d={<path d="M12 5v14M5 12h14" />} />;
export const Link = (p) => <I {...p} d={<><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>} />;
export const Screen = (p) => <I {...p} d={<><rect x="2" y="4" width="20" height="13" rx="2" /><path d="M12 17v4M8 21h8" /></>} />;
export const Copy = (p) => <I {...p} d={<><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>} />;
export const Trophy = (p) => <I {...p} d={<><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></>} />;
export const Expand = (p) => <I {...p} d={<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />} />;
export const Arrow = (p) => <I {...p} d={<path d="M5 12h14M13 5l7 7-7 7" />} />;
export const Mic = (p) => <I {...p} d={<><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5" /></>} />;
