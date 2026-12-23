const paths = {
  home: 'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  walk: 'M15 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 13l2-4 5-2 4 5 4 1M12 7l-2 7 5 3 2 5M10 14l-2 5-4 3',
  bolt: 'M14 2 3 14h8l-1 8 11-13h-8Z',
  gift: 'M2 8h20v4H2ZM4 12v9h16v-9M12 8v13M12 8C1 8 5-3 12 8 19-3 23 8 12 8',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2Z',
  next: 'M9 5l7 7-7 7',
  coin: 'M22 7a7 4 0 1 1-14 0 7 4 0 1 1 14 0M8 7v4a7 4 0 0 0 14 0V7M7 10C-1 11 1 17 9 17h3M2 14v3c0 5 14 5 14 0v-2',
  shoe: 'M4 11C1 13 2 18 5 20s7-2 9-5 9-2 7-8S14 1 11 5 8 9 4 11ZM11 6l3 2M9 9l2 2',
  balance: 'M12 3v17M8 21h8M4 7l8-2 8 2M5 7l-4 9q4 5 8 0ZM19 7l-4 9q4 5 8 0Z',
  clock: 'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 1h4M12 9v4l3 2',
  signal:
    'M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0M8 8q-4 4 0 8M16 8q4 4 0 8M5 5q-7 7 0 14M19 5q7 7 0 14',
  goal: 'M21 10A9 9 0 1 1 14 3M16 11a4 4 0 1 1-3-3M12 12l9-9M17 3v4h4',
  save: 'M12 2v13M7 10l5 5 5-5M3 15v6h18v-6',
  chart: 'M3 3v18h18M8 16V9M13 16V5M18 16v-4',
  date: 'M3 5h18v16H3ZM7 3v4M17 3v4M3 10h18',
  lab: 'M9 3h6M10 3v7L3 21h18l-7-11V3M7 15h10',
};
export const icon = (key: keyof typeof paths, cls = '') =>
  `<svg aria-hidden="true" class="${cls}" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
