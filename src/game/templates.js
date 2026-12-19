// Tasarla ekranı için hazır bölüm şablonları: başlangıç noktası olarak açılır, istenildiği gibi değiştirilir.
export const TEMPLATES = [
  {
    name: 'Tünel',
    level: {
      start: { x: -6, y: 5 },
      target: { x: 6, y: -2 },
      obstacles: [
        { x1: -1, x2: 1, y1: 1.5, y2: 7 },
        { x1: -1, x2: 1, y1: -7, y2: -0.5 },
      ],
    },
  },
  {
    name: 'Merdiven',
    level: {
      start: { x: -6, y: 6 },
      target: { x: 6, y: -2.5 },
      obstacles: [
        { x1: -3.5, x2: -2.5, y1: -7, y2: 2 },
        { x1: 2, x2: 3, y1: 0, y2: 7 },
      ],
    },
  },
  {
    name: 'Salınan Kapı',
    level: {
      start: { x: -6, y: 5 },
      target: { x: 6, y: -2 },
      obstacles: [{ x1: -0.5, x2: 0.5, y1: 0, y2: 2.5, oscillate: { amplitude: 2.5, speed: 1.2 } }],
    },
  },
];
