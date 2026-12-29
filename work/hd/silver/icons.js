const uiGlyphPaths = {
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9.4 9a2.7 2.7 0 0 1 5.3.6c0 2.2-2.7 2.2-2.7 4.2M12 17h.01',
  undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v3',
  redo: 'm15 5 5 5-5 5m5-5H10a6 6 0 0 0-6 6v3',
  open: 'M3 17V6a2 2 0 0 1 2-2h4l2.5 3H18a2 2 0 0 1 2 2M3 18l2.5-6.5a1.5 1.5 0 0 1 1.4-1H21l-2.8 8a2 2 0 0 1-1.9 1.5H5a2 2 0 0 1-2-2Z',
  save: 'M5.5 3.5H16L20.5 8v10.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2ZM8 3.5V9h7V3.5M8 20.5V14h8v6.5',
  export: 'M12 3v12m-5-5 5 5 5-5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3',
  play: 'M6.5 5.5a1.2 1.2 0 0 1 1.8-1L19 11a1.2 1.2 0 0 1 0 2L8.3 19.5a1.2 1.2 0 0 1-1.8-1Z',
  pause: 'M7 5v14M17 5v14',
  back: 'M5 5v14M18.5 5.5 9 12l9.5 6.5Z',
  next: 'M19 5v14M5.5 5.5 15 12l-9.5 6.5Z',
  replay: 'M3.5 5v5h5M4 10a8.4 8.4 0 1 1 .8 6',
  switch: 'M3.5 7.5h17L16.5 3.5M20.5 16.5h-17l4 4',
  zoom: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5M7.5 10.5h6m-3-3v6',
  compare: 'M12 2.5v19M8 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3',
  speed: 'M4.2 18.5a9.5 9.5 0 1 1 15.6 0ZM12 15l4.5-5M6.5 11l.8.8M12 7.5V9',
  full: 'M4 9V5a1 1 0 0 1 1-1h4m6 0h4a1 1 0 0 1 1 1v4m0 6v4a1 1 0 0 1-1 1h-4m-6 0H5a1 1 0 0 1-1-1v-4',
  sound: 'M3 9h4l5-4.5v15L7 15H3ZM15.5 9a4.5 4.5 0 0 1 0 6m3-9a8.5 8.5 0 0 1 0 12',
  muted: 'M3 9h4l5-4.5v15L7 15H3Zm13.5.5 5 5m0-5-5 5',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0Z',
  layers: 'm12 3 9.5 5-9.5 5-9.5-5Zm-9.5 9.5 9.5 5 9.5-5M2.5 17 12 22l9.5-5',
  folder: 'M3 6.5a2 2 0 0 1 2-2h4l2.5 3H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
  key: 'M20.5 8.5a5 5 0 0 1-6.8 4.7L11 16H8v3H5v1.5H3.5V16l7.3-7.3a5 5 0 1 1 9.7-.2ZM16.5 7.5h.01',
  trash: 'M3.5 6.5h17M9 6V3.5h6V6M5.5 7l1 12a2 2 0 0 0 2 1.5h7a2 2 0 0 0 2-1.5l1-12M10 10.5V17m4-6.5V17',
  duplicate: 'M9.5 8H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9.5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM4 16a2 2 0 0 1-1-1.8V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2',
  paste: 'M8.5 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2.5M10 3h4a1.5 1.5 0 0 1 1.5 1.5V7h-7V4.5A1.5 1.5 0 0 1 10 3ZM8.5 12h7m-7 4h5',
  add: 'M4.5 12h15M12 4.5v15',
  scan: 'M3.5 8V6A2.5 2.5 0 0 1 6 3.5h2m8 0h2A2.5 2.5 0 0 1 20.5 6v2m0 8v2a2.5 2.5 0 0 1-2.5 2.5h-2m-8 0H6A2.5 2.5 0 0 1 3.5 18v-2M2.5 12h19',
  sword: 'm8 13 9-9 4-1-1 4-9 9m-5-5 7 7M8.5 15.5 4 20m-1.5-1.5 3 3'
};
const uiGlyph=(id,size=16)=>{
  const d=Object.hasOwn(uiGlyphPaths,id)?uiGlyphPaths[id]:'';
  const n=Number.isFinite(+size)&&+size>0?+size:16;
  return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${d}"/></svg>`;
};
