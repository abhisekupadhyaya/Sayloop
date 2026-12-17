const shapes = {
  sidebar: '<rect x="2.5" y="4" width="19" height="16" rx="3"/><path d="M9.5 4v16M5.5 8h1m-1 3h1m-1 3h1" stroke-width="1.5"/>',
  wave: '<path d="M2.5 11v2M5.7 7v10M9 4v16m3-18v20m3-14v8m3.3-11v14m3.2-9v4" stroke-width="1.85"/>',
  type: '<path d="M3 8V5h13v3M9.5 6v13M6 19h7" stroke-width="2.1"/><path d="M18 4q2 1 2 2v12q0 1-2 2m4-16q-2 1-2 2m2 14q-2-1-2-2" stroke-width="1.4"/>',
  chat: '<path d="M8 15 3 18l1-4a6.8 6.8 0 0 1-2-4.6C2 5.5 5.4 3 10 3s8 2.5 8 6.4S14.5 16 10 16q-1 0-2-1Z" fill="currentColor" stroke="none"/><path d="M10 18c7.4-.2 10-4.5 10-8.8 2 1.4 3 3.3 3 5.5q0 2.6-2.3 4.5l.7 3-4-2.1Q13 21 10 18Z" stroke="none" fill="currentColor" opacity=".75"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  book: '<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14"/>',
  review: '<path d="M4 11a8 8 0 1 1 1.5 6M4 5v6h6M12 8v5l3 2"/>',
  save: '<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
  graph: '<path d="M4 20v-6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v6Zm6 0V9a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v11Zm6 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v16Z"/>',
  settings: '<path d="m9.5 4 .8-2h3.4l.8 2 2 .9 2.2-.6 2.3 2.6-.9 2 .6 1.8 1.5 1v2.5l-2 1.2-.8 1.7.5 2-2.7 2-2-.9-1.4.5-1 1.6H10l-.8-2-2-.9-2 .5-2.2-2.4.8-2-.8-2L1.5 13v-3L4 9l.7-1.7-.5-2L7 3.5 8.7 4Z"/><circle cx="12" cy="12" r="3.5"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  flame: '<path d="M10 2c6 2 4 8 7 8 1.4 0 1.6-2 1.6-2S22 12 20 17c-1 3-4 5-8 5s-8-3-8-8c0-4 2-6 2-6s.5 3 2 3c2 0 3-4 2-9Z" fill="#f98738" stroke="#f98738"/><path d="M12 13q6 6 0 8-6-2 0-8" stroke="none" fill="#ffe29b"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  play: '<path d="M6 4a1 1 0 0 1 1.5-.9l13 8a1 1 0 0 1 0 1.8l-13 8A1 1 0 0 1 6 20Z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2.5" fill="currentColor"/>',
  volume: '<path d="M3 9h4l5-4v14l-5-4H3Zm13-1q3 4 0 8m3-11q6 7 0 14"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-3 0h6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  spark: '<path d="M10 4c1 6 2 8 8 9-6 1-7 3-8 9-1-6-2-8-8-9 6-1 7-3 8-9Zm9-3v6m-3-3h6"/>',
  flag: '<path d="M5 22V3c5-4 9 4 15 0v11c-6 4-10-4-15 0"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  loop: '<path d="M20 8a9 9 0 1 0 .2 7M20 3v6h-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>'
};
function icon(name, size=20, filled=false) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`;
}
