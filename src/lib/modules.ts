// The client's own LED modules, from the specification sheets in specs.ts. Used by the calculator and the size tables.
export type Module = { place: 'indoor' | 'outdoor'; pitch: number; px: [number, number]; mm: [number, number]; max: number; avg: number };
const m = (place: Module['place'], pitch: number, w: number, h: number, max: number, avg: number, mm: [number, number] = [320, 160]): Module => ({ place, pitch, px: [w, h], mm, max, avg });
export const modules: Module[] = [
  m('indoor', 1.25, 256, 128, 586, 195), m('indoor', 1.538, 208, 104, 488, 163), m('indoor', 1.839, 174, 87, 488, 163), m('indoor', 2, 160, 80, 488, 163), m('indoor', 2.5, 128, 64, 488, 163), m('indoor', 3, 64, 64, 543, 180, [192, 192]), m('indoor', 3.076, 104, 52, 488, 163), m('indoor', 4, 80, 40, 488, 163),
  m('outdoor', 2.5, 128, 64, 879, 264), m('outdoor', 3.076, 104, 52, 879, 264), m('outdoor', 4, 80, 40, 879, 264), m('outdoor', 5, 64, 32, 879, 264), m('outdoor', 6, 32, 32, 895, 269, [192, 192]), m('outdoor', 6.667, 48, 24, 879, 264), m('outdoor', 8, 40, 20, 879, 264), m('outdoor', 10, 32, 16, 645, 194),
];
export const FT = 304.8;
/** Nearest screen that whole modules can make for a wanted size in millimetres. */
export function fit(x: Module, w: number, h: number) {
  const c = Math.max(1, Math.round(w / x.mm[0])), r = Math.max(1, Math.round(h / x.mm[1])), W = c * x.mm[0], H = r * x.mm[1], m2 = W * H / 1e6;
  return { c, r, count: c * r, w: W, h: H, m2, sqft: m2 * 10.7639, px: [c * x.px[0], r * x.px[1]] as [number, number], max: m2 * x.max, avg: m2 * x.avg };
}
