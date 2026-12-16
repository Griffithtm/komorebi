const paths = {
  users: 'M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2 M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M16 4.5a3.5 3.5 0 0 1 0 6.5 M17 14.5a4 4 0 0 1 4 4V20',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  book: 'M12 7Q8 4 2 5v14q6-1 10 2 4-3 10-2V5q-6-1-10 2v14',
  layers: 'M12 3 2 8l10 5 10-5-10-5 M2 12l10 5 10-5 M2 16l10 5 10-5',
  file: 'M6 3h8l5 5v13H5V3z M14 3v5h5 M9 12h6 M9 16h4',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Z M7 3v4m10-4v4 M3 10h18 M8 15h1m4 0h1',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2',
  check: 'm4 12 5 5L20 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
  chevron: 'm9 6 6 6-6 6',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0 M16 16l5 5',
  chart: 'M3 3v18h18 M8 16v-4m5 4V6m5 10V9',
  copy: 'M9 9h12v12H9z M5 15H3V3h12v2',
  plus: 'M4 12h16M12 4v16',
  edit: 'M4 16 17 3l4 4L8 20l-5 1z M14 6l4 4',
  school: 'm2 9 10-5 10 5-10 5z M6 11v6q6 5 12 0v-6 M22 9v7',
  location: 'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  eye: 'M2 12q10-15 20 0-10 15-20 0 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  award: 'M18 9a6 6 0 1 1-12 0 6 6 0 0 1 12 0 M8 14l-1 8 5-3 5 3-1-8',
  close: 'M6 6l12 12M6 18 18 6',
  list: 'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
  game: 'M8 6h8q4 0 5 6l1 6q-1 4-5-1l-1-1H8l-1 1q-4 5-5 1l1-6q1-6 5-6 M6 11h4m-2-2v4m7-1h.1m2-2h.1',
  download: 'M12 3v12m-5-5 5 5 5-5 M4 16v4h16v-4',
  refresh: 'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5 M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
  archive: 'M3 4h18v5H3z M5 9v11h14V9m-9 4h4',
  logout: 'M10 4H4v16h6m0-8h11l-5-5m5 5-5 5',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15 M10 10v7m4-7v7',
  undo: 'M9 4 3 10l6 6 M3 10h11q7 0 7 9',
  bell: 'M18 9a6 6 0 1 0-12 0c0 6-2 6-3 8h18c-1-2-3-2-3-8M10 20q2 3 4 0',
}

export function ClassIcon({ name, size = 20 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name === 'pen' ? 'edit' : name] ?? paths.book} />
  </svg>
}
