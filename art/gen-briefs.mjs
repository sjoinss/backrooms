// 장면 브리프 생성기: 층 팔레트 + 레이아웃 + 조명 + 소품 + 엔티티 → pixelcore 브리프(JSON)
// 사용: node gen-briefs.mjs [필터]  → scenes/briefs/<name>.json, 그리고 scenes/plans/<name>.json (refkit plan --brief)
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const S = path.resolve(HERE, '../.claude/skills/pixelcore');
const OUT = path.join(HERE, 'scenes');

// 7-3 층 팔레트 (art-notes 조사 후 조정값)
export const PAL = {
  lobby: { wall: '#B5A145', ceil: '#D8CC8E', floor: '#6E5E30', light: '#FFF6C2', door: '#3A3110', stain: '#4E4420', haze: '#8A7A40', key: '#FFF2C0' },
  red:   { wall: '#8E2F22', ceil: '#6E2A20', floor: '#5A1E16', light: '#FFD2B0', door: '#2A0E0A', stain: '#3A120E', haze: '#5A2018', key: '#FFC8A8' },
  garage:{ wall: '#8A8A84', ceil: '#4A4A48', floor: '#5C5E5C', light: '#E8F2F4', door: '#3E4446', stain: '#3E403E', haze: '#9AA4A8', key: '#E8F4F8' },
  library: { wall: '#5A4430', ceil: '#2E2418', floor: '#3A2A1E', light: '#F0D8A0', door: '#2A1C12', stain: '#22180E', haze: '#4A3826', key: '#F4DCA8' },
  arcade: { wall: '#2A1E3A', ceil: '#140E20', floor: '#1E1628', light: '#E0C0FF', door: '#100A18', stain: '#0E0A14', haze: '#3A2850', key: '#E8D0FF' },
  party: { wall: '#C8A878', ceil: '#E0D0B0', floor: '#6A4A6A', light: '#FFF0D0', door: '#5A3A5A', stain: '#4A304A', haze: '#B09080', key: '#FFF2DC' },
  boiler: { wall: '#4A3428', ceil: '#2A2018', floor: '#2E2620', light: '#F0B070', door: '#1E1610', stain: '#1A120C', haze: '#5A3A24', key: '#F4C088' },
  hotel: { wall: '#6A3A2E', ceil: '#3A2A22', floor: '#5A1E1A', light: '#F2D8A8', door: '#4A2E1E', stain: '#3A1410', haze: '#4A2A20', key: '#F6DEB0' },
  office: { wall: '#A8A08A', ceil: '#C8C4B4', floor: '#5E6064', light: '#F4F2E8', door: '#4A4E54', stain: '#46484C', haze: '#8A8678', key: '#F6F2E4' },
  station: { wall: '#4A5552', ceil: '#22302F', floor: '#1F2A2E', light: '#BFE0E6', door: '#101A1C', stain: '#141C1E', haze: '#2C3A3A', key: '#D6EEF2' },
  pool:  { wall: '#C8DAD4', ceil: '#E2EAE4', floor: '#8AA8A4', light: '#FFF8E6', door: '#2E4E54', stain: '#3E8A94', haze: '#A8C8C4', key: '#FFF6E4' },
  cave:  { wall: '#4E4236', ceil: '#2A221A', floor: '#3A3026', light: '#F0D6A8', door: '#0E0A08', stain: '#1C1610', haze: '#2E261E', key: '#F2DAB0' },
  dark:  { wall: '#2E3448', ceil: '#14161E', floor: '#1A1C22', light: '#F2F0E6', door: '#4A505C', stain: '#101216', haze: '#202434', key: '#E8E8F0' },
};

const WALLPAT = { lobby: 'none', red: 'none', garage: { kind: 'panels', cell: 0.3 }, dark: { kind: 'courses', cell: 0.05 }, station: { kind: 'courses', cell: 0.045 }, office: 'none', hotel: { kind: 'streaks', cell: 0.03 }, boiler: { kind: 'courses', cell: 0.05 }, party: { kind: 'streaks', cell: 0.06 }, library: { kind: 'boards', cell: 0.03 }, arcade: 'none', pool: { kind: 'tiles', cell: 0.06 }, cave: { kind: 'marks', cell: 0.08 } };

// 원근 상자: 정면 벽 [x0,y0,x1,y1] (부록 A: 중심, 반폭 18/136, 반높이 12/56)
const BX0 = 0.368, BX1 = 0.632, BY0 = 0.286, BY1 = 0.714;

function lightCfg(p, light) {
  // lit: 천장 형광등 켜짐 / dim: 약하게 / dark: 거의 검정 / emergency: 보라 비상등
  const L = {
    lit:       { key: 0.5, fill: [0.4, 0.46], emis: 110, lamp: 0.5 },
    dim:       { key: 0.28, fill: [0.24, 0.3], emis: 50, lamp: 0.3 },
    dark:      { key: 0.08, fill: [0.06, 0.08], emis: 0 },
    emergency: { key: 0.2, fill: [0.14, 0.18], emis: 0 },
  }[light];
  return L;
}

function corridor({ pal, light = 'lit', depth = 1, lamps = 'rows', backDoor = true, extra = [], lampsExtra = [] }) {
  const p = PAL[pal], L = lightCfg(p, light);
  const shapes = [];
  const lampList = [];
  // 천장, 바닥, 좌우 벽 (소실점으로 모이는 사다리꼴)
  shapes.push({ id: 'ceil', plane: 'play', outline: [[0, 0], [1, 0], [BX1, BY0], [BX0, BY0]], tone: p.ceil,
    form: { kind: 'plane', pitch: -70, horizon: BY0 }, pattern: { kind: 'tiles', cell: 0.14 }, role: 'mass', cast: 'none' });
  shapes.push({ id: 'floor', plane: 'play', outline: [[BX0, BY1], [BX1, BY1], [1, 1], [0, 1]], tone: p.floor,
    form: { kind: 'plane', pitch: 70, horizon: BY1 }, pattern: pal === 'lobby' || pal === 'red' ? { kind: 'weave', cell: 0.03 } : { kind: 'cells', cell: 0.1 }, role: 'mass', cast: 'none' });
  shapes.push({ id: 'wallL', plane: 'play', outline: [[0, 0], [BX0, BY0], [BX0, BY1], [0, 1]], tone: p.wall,
    form: { kind: 'plane', yaw: 65 }, pattern: WALLPAT[pal], role: 'mass', cast: 'none' });
  shapes.push({ id: 'wallR', plane: 'play', outline: [[1, 0], [BX1, BY0], [BX1, BY1], [1, 1]], tone: p.wall,
    form: { kind: 'plane', yaw: -65 }, pattern: WALLPAT[pal], role: 'mass', cast: 'none' });
  shapes.push({ id: 'back', plane: 'mid', box: [BX0, BY0, BX1 - BX0, BY1 - BY0], tone: p.wall, form: 'flat',
    pattern: WALLPAT[pal], role: 'mass', cast: 'none' });
  if (backDoor) shapes.push({ id: 'backdoor', plane: 'mid', box: [0.47, 0.43, 0.06, 0.284], tone: p.door, form: 'flat', role: 'opening' });
  // 천장 형광등 줄: 가까울수록 크고 위쪽
  if (lamps === 'rows' && L.emis > 0) {
    const rows = [[0.035, 0.12, 0.05], [0.13, 0.075, 0.035], [0.215, 0.045, 0.025]];
    rows.forEach(([y, w, h], i) => {
      for (const side of [-1, 1]) {
        const cx = 0.5 + side * (0.1 - i * 0.03);
        shapes.push({ id: `lamp${i}${side < 0 ? 'l' : 'r'}`, plane: 'play', box: [cx - w / 2, y, w, h], tone: p.light, form: 'flat', role: 'light', emis: L.emis, cast: 'none' });
        if (i === 0) lampList.push({ x: cx, y: y + h, radius: L.lamp, color: p.light, plane: 'play' });
      }
    });
  }
  shapes.push(...extra);
  lampList.push(...lampsExtra);
  return {
    size: [136, 56], scene: [1, 1], planes: ['mid'], backdrop: false, shapes,
    light: {
      key: { azimuth: 90, elevation: 70, behind: false, color: p.key, intensity: L.key },
      fill: { near: L.fill[0], far: L.fill[1] },
      haze: { color: (light === 'dark' || light === 'emergency') ? '#08080A' : light === 'dim' ? p.stain : p.haze, from: 0.3, to: 0.55 },
      lamps: lampList, mirrors: [],
    },
    motion: [],
    regions: [
      { name: 'wallL', box: [0, 0.1, BX0, 0.8], shape: 'wallL' },
      { name: 'floor', box: [0.1, BY1, 0.8, 1 - BY1], shape: 'floor' },
      { name: 'back', box: [BX0, BY0, BX1 - BX0, BY1 - BY0], shape: 'back' },
    ],
  };
}

// ── 소품 (브리프 도형) ──
const P = {
  outletL: (p) => ({ id: 'outlet', plane: 'play', box: [0.2, 0.76, 0.025, 0.06], tone: '#E8E2C8', form: 'flat', role: 'accent' }),
  stain: (p, x = 0.3, y = 0.82, w = 0.22, h = 0.08, id = 'stain') => ({ id, plane: 'play', box: [x, y, w, h], tone: p.stain, form: 'flat', role: 'mass', cast: 'none', edge: { kind: 'wobble', amp: 0.03, cell: 0.06 } }),
  doorL: (p, id = 'doorL') => ({ id, plane: 'play', outline: [[0.17, 0.22], [0.27, 0.255], [0.27, 0.77], [0.17, 0.82]], tone: p.door, form: 'flat', role: 'opening' }),
  doorR: (p, id = 'doorR') => ({ id, plane: 'play', outline: [[0.83, 0.22], [0.73, 0.255], [0.73, 0.77], [0.83, 0.82]], tone: p.door, form: 'flat', role: 'opening' }),
  vent: (p) => ({ id: 'vent', plane: 'mid', box: [0.555, 0.56, 0.05, 0.12], tone: '#9A9A8C', form: { kind: 'flat', ridged: { along: 'v', period: 0.03, profile: 'step' } }, pattern: { kind: 'boards', cell: 0.02 }, role: 'mass' }),
  ladderPiece: (p, x, id) => ({ id, plane: 'play', box: [x, 0.8, 0.07, 0.04], tone: '#9C9C94', form: { kind: 'round', of: 'cylinderX' }, role: 'accent' }),
  ladder: (p) => ({ id: 'ladder', plane: 'mid', box: [0.44, 0.27, 0.05, 0.45], tone: '#A8A8A0', form: 'flat', pattern: { kind: 'courses', cell: 0.06 }, role: 'mass' }),
  ceilHole: (p) => ({ id: 'ceilhole', plane: 'play', box: [0.44, 0.1, 0.12, 0.06], tone: '#0A0804', form: 'flat', role: 'opening' }),
  pits: (p) => [
    { id: 'pit1', plane: 'play', outline: [[0.30, 0.78], [0.44, 0.78], [0.42, 0.86], [0.24, 0.86]], tone: '#040302', form: 'flat', role: 'opening', group: 'pit' },
    { id: 'pit2', plane: 'play', outline: [[0.55, 0.74], [0.63, 0.74], [0.66, 0.79], [0.56, 0.79]], tone: '#040302', form: 'flat', role: 'opening', group: 'pit' },
    { id: 'pit3', plane: 'play', outline: [[0.6, 0.88], [0.8, 0.88], [0.86, 0.97], [0.63, 0.97]], tone: '#040302', form: 'flat', role: 'opening', group: 'pit' },
    { id: 'pit4', plane: 'play', outline: [[0.4, 0.72], [0.46, 0.72], [0.455, 0.745], [0.39, 0.745]], tone: '#040302', form: 'flat', role: 'opening', group: 'pit' },
  ],
  pillar: (p, x, w, id) => ({ id, plane: 'play', box: [x, 0.1, w, 0.86], tone: '#9A9A94', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'cells', cell: 0.08 }, role: 'mass', group: 'pillar' }),
  car: (p, x, y, w, color, id) => ({ id, plane: 'play', outline: [[x, y + 0.13], [x + w * 0.18, y + 0.03], [x + w * 0.75, y], [x + w, y + 0.1], [x + w, y + 0.24], [x, y + 0.24]], tone: color, form: 'relief', pattern: 'none', role: 'mass', group: 'car' }),
  steelDoor: (p) => ({ id: 'steeldoor', plane: 'mid', box: [0.42, 0.36, 0.16, 0.354], tone: '#56605E', form: 'flat', pattern: { kind: 'panels', cell: 0.08 }, role: 'mass' }),
  plate: (p) => ({ id: 'plate', plane: 'mid', box: [0.475, 0.31, 0.05, 0.04], tone: '#E8E4D0', form: 'flat', role: 'accent', emis: 20 }),
  exitSign: (p, x = 0.48) => ({ id: 'exit', plane: 'mid', box: [x, 0.3, 0.04, 0.035], tone: '#5FBF7A', form: 'flat', role: 'light', emis: 100 }),
  elevator: (p) => ({ id: 'elev', plane: 'mid', box: [0.43, 0.33, 0.14, 0.384], tone: '#6A6E70', form: 'flat', pattern: { kind: 'panels', cell: 0.06 }, role: 'mass' }),
  elevGap: (p) => ({ id: 'elevgap', plane: 'mid', box: [0.497, 0.34, 0.006, 0.374], tone: '#1A1C1C', form: 'flat', role: 'opening' }),
  buttons: (p) => [['#B23A2E', 0.335], ['#3A5FA8', 0.375], ['#D4B040', 0.415], ['#D8D8D0', 0.455]].map(([c, y], i) => ({ id: `btn${i}`, plane: 'mid', box: [0.59, y, 0.015, 0.03], tone: c, form: 'flat', role: 'light', emis: 60, group: 'btn' })),
  pipes: (p, id = 'pipes') => [
    { id: id + 'a', plane: 'play', outline: [[0, 0.05], [BX0, BY0 + 0.02], [BX0, BY0 + 0.06], [0, 0.16]], tone: '#5A4A3A', form: { kind: 'round', of: 'cylinderX' }, role: 'mass', group: 'pipe' },
    { id: id + 'b', plane: 'play', outline: [[1, 0.1], [BX1, BY0 + 0.04], [BX1, BY0 + 0.075], [1, 0.2]], tone: '#4E4236', form: { kind: 'round', of: 'cylinderX' }, role: 'mass', group: 'pipe' },
    { id: id + 'c', plane: 'play', outline: [[0, 0.62], [BX0, 0.6], [BX0, 0.635], [0, 0.72]], tone: '#5A4A3A', form: { kind: 'round', of: 'cylinderX' }, role: 'mass', group: 'pipe' },
  ],
  terminal: (p) => [
    { id: 'term', plane: 'mid', box: [0.45, 0.46, 0.1, 0.254], tone: '#3A3E46', form: 'flat', role: 'mass' },
    { id: 'screen', plane: 'mid', box: [0.462, 0.49, 0.076, 0.08], tone: '#7FC7A0', form: 'flat', role: 'light', emis: 105 },
  ],
  gate: (p) => ({ id: 'gate', plane: 'mid', box: [BX0 + 0.01, BY0 + 0.02, BX1 - BX0 - 0.02, BY1 - BY0 - 0.02], tone: '#5A606A', form: { kind: 'flat', ridged: { along: 'u', period: 0.025, profile: 'step' } }, pattern: { kind: 'boards', cell: 0.025 }, role: 'mass' }),
  emergencyLamp: (p, x, y, id) => ({ id, plane: 'play', box: [x, y, 0.03, 0.03], tone: '#8A4FC8', form: 'flat', role: 'light', emis: 110 }),
  crate: (p, x, id) => ({ id, plane: 'play', box: [x, 0.7, 0.09, 0.16], tone: '#7A5A36', form: 'relief', pattern: { kind: 'boards', cell: 0.03 }, role: 'mass', group: 'crate' }),
  drawing: (p) => ({ id: 'drawing', plane: 'play', outline: [[0.06, 0.3], [0.16, 0.33], [0.16, 0.5], [0.06, 0.51]], tone: '#6E6A62', form: 'flat', pattern: { kind: 'marks', cell: 0.04 }, role: 'mass' }),
};

// ── 엔티티 실루엣 (얼굴 없음) ──
// 바닥선 0.714 기준 윤곽을 키우고 아래로 내린다 (가까이 서 있는 것처럼)
const grow = (o, k, foot) => o.map(([x, y]) => [+(0.5 + (x - 0.5) * k * 0.9).toFixed(4), +(foot - (0.714 - y) * k).toFixed(4)]);
const E = {
  bacteria: () => ({ id: 'bacteria', plane: 'play', outline: grow([[0.493, 0.3], [0.507, 0.3], [0.51, 0.38], [0.53, 0.5], [0.52, 0.51], [0.505, 0.42], [0.51, 0.714], [0.502, 0.714], [0.5, 0.55], [0.498, 0.714], [0.49, 0.714], [0.495, 0.42], [0.48, 0.51], [0.47, 0.5], [0.49, 0.38]], 1.8, 0.86), tone: '#060604', form: 'flat', role: 'mass', unlit: true, cast: 'none' }),
  skinstealer: () => ({ id: 'skinstealer', plane: 'play', outline: grow([[0.475, 0.37], [0.495, 0.34], [0.505, 0.36], [0.515, 0.4], [0.525, 0.52], [0.52, 0.6], [0.515, 0.714], [0.503, 0.714], [0.5, 0.6], [0.497, 0.714], [0.485, 0.714], [0.48, 0.6], [0.475, 0.52], [0.48, 0.42], [0.47, 0.4]], 1.7, 0.86), tone: '#CFC8BC', form: 'relief', role: 'mass' }),
  smiler: (n = 1) => {
    const out = [];
    const spots = [[0.5, 0.42], [0.28, 0.3], [0.74, 0.36], [0.16, 0.55], [0.86, 0.6], [0.62, 0.2]];
    for (let i = 0; i < n; i++) {
      const [x, y] = spots[i];
      out.push({ id: `eyeL${i}`, plane: 'play', box: [x - 0.032, y - 0.01, 0.018, 0.05], tone: '#FFFFFF', form: 'flat', role: 'accent', unlit: true, cast: 'none', group: 'eye' });
      out.push({ id: `eyeR${i}`, plane: 'play', box: [x + 0.014, y - 0.01, 0.018, 0.05], tone: '#FFFFFF', form: 'flat', role: 'accent', unlit: true, cast: 'none', group: 'eye' });
      out.push({ id: `teeth${i}`, plane: 'play', outline: [[x - 0.045, y + 0.08], [x + 0.045, y + 0.08], [x + 0.03, y + 0.12], [x - 0.03, y + 0.12]], tone: '#F0F0E8', form: 'flat', role: 'accent', unlit: true, cast: 'none', edge: { kind: 'step', amp: 0.02, cell: 0.015 }, group: 'teeth' });
    }
    return out;
  },
};

// ── 장면 목록: 방 데이터의 scene 키 = 이름 ──
const SCENES = {};
const add = (name, b) => { SCENES[name] = b; };
const lob = PAL.lobby, red = PAL.red, gar = PAL.garage, drk = PAL.dark;

// 층 0
for (const light of ['lit', 'dim']) {
  add(`f0_hall_${light}`, corridor({ pal: 'lobby', light, extra: [P.outletL(lob), P.stain(lob)] }));
  add(`f0_doors_${light}`, corridor({ pal: 'lobby', light, extra: [P.doorL(lob), P.doorR(lob), P.stain(lob, 0.55, 0.88, 0.2, 0.07)] }));
  add(`f0_arch_${light}`, corridor({ pal: 'lobby', light, backDoor: false, extra: [{ id: 'arch', plane: 'mid', outline: [[0.43, 0.714], [0.43, 0.42], [0.47, 0.36], [0.53, 0.36], [0.57, 0.42], [0.57, 0.714]], tone: '#2A2410', form: 'flat', role: 'opening' }, P.outletL(lob)] }));
  add(`f0_piece_${light}`, corridor({ pal: 'lobby', light, extra: [P.ladderPiece(lob, 0.46, 'piece'), P.stain(lob, 0.18, 0.86, 0.2, 0.07)] }));
  add(`f0_ladder_${light}`, corridor({ pal: 'lobby', light, extra: [P.ceilHole(lob), P.ladder(lob)] }));
  add(`f0_pits_${light}`, corridor({ pal: 'lobby', light, extra: [...P.pits(lob)] }));
  add(`f0_vent_${light}`, corridor({ pal: 'lobby', light, backDoor: false, extra: [P.vent(lob), P.stain(lob)] }));
}
add('f0_red_lit', corridor({ pal: 'red', light: 'lit', extra: [P.stain(red, 0.25, 0.8, 0.3, 0.1)] }));
add('f0_hall_dark', corridor({ pal: 'lobby', light: 'dark', extra: [P.stain(lob, 0.2, 0.78, 0.6, 0.18, 'water')] }));
// 엔티티 장면은 배경만 만들고 엔티티는 entities.py가 픽셀 단위로 그려 합성한다
add('f0_bacteria', corridor({ pal: 'lobby', light: 'dim', backDoor: false, extra: [P.stain(lob, 0.28, 0.84, 0.3, 0.08)] }));

// 층 1
const cars = (rowY = 0.58) => [P.car(gar, 0.02, rowY, 0.22, '#B23A2E', 'carR'), P.car(gar, 0.76, rowY, 0.22, '#3A5FA8', 'carB')];
for (const light of ['lit', 'dim', 'dark']) {
  add(`f1_garage_${light}`, corridor({ pal: 'garage', light, backDoor: false, extra: [P.pillar(gar, 0.3, 0.05, 'pil1'), P.pillar(gar, 0.65, 0.05, 'pil2'), ...cars(), P.exitSign(gar)] }));
  add(`f1_cars_${light}`, corridor({ pal: 'garage', light, backDoor: false, extra: [P.car(gar, 0.02, 0.6, 0.24, '#D4B040', 'carY'), P.car(gar, 0.74, 0.6, 0.24, '#D8D8D0', 'carW'), P.car(gar, 0.4, 0.52, 0.2, '#B23A2E', 'carR2')] }));
  add(`f1_hall_${light}`, corridor({ pal: 'garage', light, extra: [P.crate(gar, 0.08, 'crate1'), P.drawing(gar), P.exitSign(gar)] }));
  add(`f1_gate_${light}`, corridor({ pal: 'garage', light, backDoor: false, extra: [P.steelDoor(gar), P.plate(gar)] }));
  add(`f1_elev_${light}`, corridor({ pal: 'garage', light, backDoor: false, extra: [P.elevator(gar), P.elevGap(gar), ...P.buttons(gar)] }));
}
add('f1_skinstealer', corridor({ pal: 'garage', light: 'dim', backDoor: false, extra: [P.pillar(gar, 0.22, 0.05, 'pil1'), P.pillar(gar, 0.74, 0.05, 'pil2'), P.car(gar, 0.0, 0.6, 0.18, '#3A5FA8', 'carB')] }));

// 층 2: lit / dark / emergency
const emer = (light) => light === 'emergency' ? { lampsExtra: [{ x: 0.2, y: 0.12, radius: 0.6, color: '#8A4FC8', plane: 'play' }, { x: 0.8, y: 0.12, radius: 0.6, color: '#8A4FC8', plane: 'play' }] } : {};
const emerShapes = (light) => light === 'emergency' ? [P.emergencyLamp(drk, 0.185, 0.1, 'em1'), P.emergencyLamp(drk, 0.785, 0.1, 'em2')] : [];
for (const light of ['lit', 'dark', 'emergency']) {
  add(`f2_hall_${light}`, corridor({ pal: 'dark', light, ...emer(light), extra: [...emerShapes(light)] }));
  add(`f2_twodoor_${light}`, corridor({ pal: 'dark', light, ...emer(light), extra: [P.doorL(drk), P.doorR(drk), ...emerShapes(light)] }));
  add(`f2_hub_${light}`, corridor({ pal: 'dark', light, backDoor: false, ...emer(light), extra: [...P.terminal(drk), ...emerShapes(light)],
    lampsExtra: [...(emer(light).lampsExtra || []), { x: 0.5, y: 0.53, radius: 0.25, color: '#7FC7A0', plane: 'mid' }] }));
  add(`f2_gate_${light}`, corridor({ pal: 'dark', light, backDoor: false, ...emer(light), extra: [P.gate(drk), ...emerShapes(light)] }));
  add(`f2_pipes_${light}`, corridor({ pal: 'dark', light, ...emer(light), extra: [...P.pipes(drk), ...emerShapes(light)] }));
}
add('f2_smiler', corridor({ pal: 'dark', light: 'dark', extra: [] }));

// 층 3 — 전기 변전소 (art-notes/floor-3.md)
const st = PAL.station;
const S3 = {
  // 색이 제각각인 벽돌: 벽 위에 다른 색 벽돌 덩어리
  bricks: () => [
    { id: 'brA', plane: 'play', outline: [[0.02, 0.32], [0.16, 0.36], [0.16, 0.56], [0.02, 0.56]], tone: '#6A4A3C', form: 'flat', pattern: { kind: 'courses', cell: 0.045 }, role: 'mass', cast: 'none', group: 'brick' },
    { id: 'brB', plane: 'play', outline: [[0.86, 0.14], [0.98, 0.1], [0.98, 0.34], [0.86, 0.36]], tone: '#7A6A40', form: 'flat', pattern: { kind: 'courses', cell: 0.045 }, role: 'mass', cast: 'none', group: 'brick' },
    { id: 'brC', plane: 'play', outline: [[0.22, 0.6], [0.32, 0.62], [0.32, 0.78], [0.22, 0.8]], tone: '#5C6066', form: 'flat', pattern: { kind: 'courses', cell: 0.045 }, role: 'mass', cast: 'none', group: 'brick' },
  ],
  // 천장을 따라 지나가는 케이블 다발
  cables: () => [
    { id: 'cabA', plane: 'play', outline: [[0.2, 0.0], [0.45, 0.28], [0.46, 0.28], [0.25, 0.0]], tone: '#0C1010', form: { kind: 'round', of: 'cylinderX' }, role: 'mass', cast: 'none', group: 'cable' },
    { id: 'cabB', plane: 'play', outline: [[0.78, 0.0], [0.56, 0.28], [0.555, 0.28], [0.73, 0.0]], tone: '#0E1212', form: { kind: 'round', of: 'cylinderX' }, role: 'mass', cast: 'none', group: 'cable' },
    { id: 'cabC', plane: 'play', outline: [[0.3, 0.0], [0.47, 0.28], [0.475, 0.28], [0.33, 0.0]], tone: '#3A2414', form: 'flat', role: 'mass', cast: 'none', group: 'cable' },
  ],
  box: (x, y, id) => [
    { id, plane: 'play', box: [x, y, 0.06, 0.16], tone: '#6E7A7A', form: 'relief', pattern: { kind: 'panels', cell: 0.05 }, role: 'mass', group: 'ebox' },
    { id: id + 'l', plane: 'play', box: [x + 0.015, y + 0.03, 0.012, 0.03], tone: '#D9694F', form: 'flat', role: 'light', emis: 100, group: 'elight' },
  ],
  panel: () => [
    { id: 'panel', plane: 'mid', box: [0.41, 0.36, 0.18, 0.3], tone: '#5E6A6A', form: 'flat', pattern: { kind: 'panels', cell: 0.06 }, role: 'mass' },
    ...[0.44, 0.49, 0.54].map((x, i) => ({ id: 'lev' + i, plane: 'mid', box: [x, 0.46, 0.02, 0.12], tone: '#C9B040', form: 'flat', role: 'mass', group: 'lever' })),
    ...[0.44, 0.49, 0.54].map((x, i) => ({ id: 'lamp' + i + 'p', plane: 'mid', box: [x, 0.4, 0.02, 0.03], tone: '#7FC77F', form: 'flat', role: 'light', emis: 90, group: 'plamp' })),
  ],
  gen: () => [
    { id: 'genL', plane: 'play', outline: [[0.0, 0.3], [0.26, 0.4], [0.26, 0.82], [0.0, 0.92]], tone: '#4E5A58', form: 'relief', pattern: { kind: 'boards', cell: 0.04 }, role: 'mass', group: 'gen' },
    { id: 'genR', plane: 'play', outline: [[1.0, 0.34], [0.76, 0.42], [0.76, 0.8], [1.0, 0.9]], tone: '#56605C', form: 'relief', pattern: { kind: 'boards', cell: 0.04 }, role: 'mass', group: 'gen' },
    { id: 'genLamp', plane: 'play', box: [0.18, 0.46, 0.03, 0.04], tone: '#E0A040', form: 'flat', role: 'light', emis: 110 },
  ],
  water: (glow) => [
    { id: 'water', plane: 'play', outline: [[0.38, 0.73], [0.62, 0.73], [0.92, 0.98], [0.08, 0.98]], tone: glow ? '#2A7A90' : '#0C0E10', form: { kind: 'plane', pitch: 70, horizon: 0.714 }, pattern: { kind: 'streaks', cell: 0.03 }, role: glow ? 'light' : 'mass', emis: glow ? 34 : 0, reflect: 0.4, gloss: 0.6, cast: 'none' },
  ],
  bars: () => [{ id: 'bars', plane: 'mid', box: [BX0 + 0.02, BY0 + 0.02, BX1 - BX0 - 0.04, BY1 - BY0 - 0.02], tone: '#7A8A8C', form: { kind: 'flat', ridged: { along: 'u', period: 0.02, profile: 'step' } }, pattern: { kind: 'boards', cell: 0.02 }, role: 'mass' },
    { id: 'gl', plane: 'mid', box: [0.485, 0.29, 0.03, 0.025], tone: '#D9694F', form: 'flat', role: 'light', emis: 100 }],
};
const s3 = (light, extra, opts = {}) => corridor({ pal: 'station', light, extra: [...S3.bricks(), ...S3.cables(), ...extra], ...opts });
for (const light of ['lit', 'dim']) {
  add(`f3_pipes_${light}`, corridor({ pal: 'station', light, extra: [...P.pipes(st), ...P.pipes(st, 'pipes2').map((x) => ({ ...x, id: x.id, outline: x.outline.map(([a, b]) => [a, Math.min(1, b + 0.22)]) }))] }));
  add(`f3_gate_${light}`, s3(light, [...S3.bars(), ...S3.box(0.1, 0.42, 'eb1')], { backDoor: false }));
  add(`f3_panel_${light}`, s3(light, [...S3.panel(), ...S3.box(0.84, 0.4, 'eb2')], { backDoor: false }));
  add(`f3_gen_${light}`, s3(light, [...S3.gen()]));
}
for (const light of ['lit', 'dim', 'dark']) add(`f3_hall_${light}`, s3(light, [...S3.box(0.12, 0.42, 'eb1'), ...S3.box(0.82, 0.38, 'eb2')]));
add('f3_water_lit', s3('dim', [...S3.water(true), ...S3.box(0.12, 0.42, 'eb1')], { lampsExtra: [{ x: 0.5, y: 0.85, radius: 0.5, color: '#3FA8C0', plane: 'play' }] }));
for (const light of ['lit', 'dim']) add(`f3_flood_${light}`, s3(light, [...S3.water(false)]));
add('f3_spider', corridor({ pal: 'station', light: 'dim', extra: [...P.pipes(st)] }));
add('f3_hound', s3('dim', [...S3.box(0.82, 0.38, 'eb2')]));

// 층 4 — 폐업 사무실
const of = PAL.office;
const S4 = {
  cam: (x) => [
    { id: 'cam', plane: 'play', box: [x, 0.06, 0.04, 0.05], tone: '#2A2C30', form: 'relief', role: 'mass', cast: 'none' },
    { id: 'camL', plane: 'play', box: [x + 0.012, 0.09, 0.014, 0.02], tone: '#D9694F', form: 'flat', role: 'light', emis: 110 },
  ],
  cubes: () => [
    { id: 'cubL', plane: 'play', outline: [[0.0, 0.5], [0.3, 0.56], [0.3, 0.8], [0.0, 0.9]], tone: '#7A8088', form: 'relief', pattern: { kind: 'weave', cell: 0.03 }, role: 'mass', group: 'cube' },
    { id: 'cubR', plane: 'play', outline: [[1.0, 0.5], [0.7, 0.56], [0.7, 0.8], [1.0, 0.9]], tone: '#727880', form: 'relief', pattern: { kind: 'weave', cell: 0.03 }, role: 'mass', group: 'cube' },
    { id: 'monL', plane: 'play', box: [0.12, 0.44, 0.08, 0.09], tone: '#1E2024', form: 'flat', role: 'mass', group: 'mon' },
    { id: 'monR', plane: 'play', box: [0.8, 0.44, 0.08, 0.09], tone: '#1E2024', form: 'flat', role: 'mass', group: 'mon' },
  ],
  monitors: () => [0.4, 0.47, 0.54].flatMap((x, i) => [0.42, 0.52].map((y, j) => ({ id: `sm${i}${j}`, plane: 'mid', box: [x, y, 0.06, 0.07], tone: '#5A8A9A', form: 'flat', role: 'light', emis: 60, group: 'smon' }))),
  desk: () => [{ id: 'desk', plane: 'play', box: [0.3, 0.66, 0.4, 0.1], tone: '#6A5A44', form: 'relief', pattern: { kind: 'boards', cell: 0.03 }, role: 'mass' },
    { id: 'btn', plane: 'play', box: [0.48, 0.63, 0.04, 0.03], tone: '#C83A2E', form: 'relief', role: 'light', emis: 70 }],
  stairs: () => [
    { id: 'stairs', plane: 'mid', box: [BX0 + 0.02, BY0 + 0.06, BX1 - BX0 - 0.04, BY1 - BY0 - 0.06], tone: '#5A5C60', form: { kind: 'flat', ridged: { along: 'v', period: 0.04, profile: 'step' } }, pattern: { kind: 'courses', cell: 0.04 }, role: 'mass' },
    { id: 'rail', plane: 'mid', outline: [[0.4, 0.4], [0.62, 0.62], [0.62, 0.64], [0.4, 0.42]], tone: '#8A8C90', form: 'flat', role: 'mass' },
  ],
};
for (const light of ['lit', 'dim']) {
  add(`f4_hall_${light}`, corridor({ pal: 'office', light, extra: [...S4.cam(0.78)] }));
  add(`f4_office_${light}`, corridor({ pal: 'office', light, extra: [...S4.cubes(), ...S4.cam(0.8)] }));
}
add('f4_security_dim', corridor({ pal: 'office', light: 'dim', backDoor: false, extra: [...S4.monitors(), ...S4.desk()] }));
add('f4_stairs_dim', corridor({ pal: 'office', light: 'dim', backDoor: false, extra: [...S4.stairs(), P.exitSign(of, 0.48)] }));

// 층 5 — 공포 호텔
const ht = PAL.hotel;
const S5 = {
  doors: () => [P.doorL(ht, 'dL'), P.doorR(ht, 'dR'),
    { id: 'plL', plane: 'play', box: [0.2, 0.34, 0.04, 0.03], tone: '#C9A050', form: 'flat', role: 'accent' },
    { id: 'plR', plane: 'play', box: [0.76, 0.34, 0.04, 0.03], tone: '#C9A050', form: 'flat', role: 'accent' }],
  chandelier: () => [{ id: 'chan', plane: 'play', outline: [[0.44, 0.04], [0.56, 0.04], [0.6, 0.12], [0.4, 0.12]], tone: '#E8C070', form: 'flat', role: 'light', emis: 115 }],
  desk: () => [{ id: 'fdesk', plane: 'play', box: [0.06, 0.6, 0.3, 0.16], tone: '#5A3A22', form: 'relief', pattern: { kind: 'boards', cell: 0.03 }, role: 'mass' },
    { id: 'vend', plane: 'play', box: [0.76, 0.36, 0.12, 0.42], tone: '#3A4A5A', form: 'relief', pattern: { kind: 'panels', cell: 0.05 }, role: 'mass' },
    { id: 'vendL', plane: 'play', box: [0.78, 0.4, 0.08, 0.12], tone: '#9AD0E0', form: 'flat', role: 'light', emis: 70 }],
  bed: () => [{ id: 'bed', plane: 'play', outline: [[0.3, 0.62], [0.7, 0.62], [0.8, 0.82], [0.2, 0.82]], tone: '#C8C0B0', form: 'relief', pattern: { kind: 'weave', cell: 0.03 }, role: 'mass' },
    { id: 'head', plane: 'mid', box: [0.4, 0.5, 0.2, 0.14], tone: '#5A3A22', form: 'flat', pattern: { kind: 'boards', cell: 0.03 }, role: 'mass' }],
};
add('f5_lobby_lit', corridor({ pal: 'hotel', light: 'lit', backDoor: false, extra: [...S5.chandelier(), ...S5.desk(), P.elevator(ht), P.elevGap(ht)] }));
for (const light of ['lit', 'dim']) add(`f5_hall_${light}`, corridor({ pal: 'hotel', light, extra: [...S5.doors()] }));
for (const light of ['dim', 'dark']) add(`f5_room_${light}`, corridor({ pal: 'hotel', light, backDoor: false, extra: [...S5.bed()] }));
add('f5_stair_dim', corridor({ pal: 'hotel', light: 'dim', backDoor: false, extra: [...S4.stairs(), P.exitSign(ht, 0.48)] }));
add('f5_moths', corridor({ pal: 'hotel', light: 'dim', backDoor: false, extra: [] }));
add('f5_skinstealer', corridor({ pal: 'hotel', light: 'dim', backDoor: false, extra: [...S5.bed()] }));
add('f5_hound', corridor({ pal: 'hotel', light: 'dim', extra: [...S5.doors()] }));

// 층 6 — 보일러실
const bo = PAL.boiler;
const S6 = {
  sign: (x) => P.exitSign(bo, x),
  valve: () => [{ id: 'vw', plane: 'mid', box: [0.45, 0.42, 0.1, 0.22], tone: '#B03A28', form: { kind: 'round', of: 'sphere' }, role: 'mass' },
    { id: 'gauge', plane: 'mid', box: [0.57, 0.38, 0.05, 0.1], tone: '#E8E0C8', form: { kind: 'round', of: 'sphere' }, role: 'accent' }],
  boiler: () => [{ id: 'boil', plane: 'mid', box: [0.39, 0.3, 0.22, 0.414], tone: '#5A4A3A', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'panels', cell: 0.06 }, role: 'mass' },
    { id: 'fire', plane: 'mid', box: [0.46, 0.56, 0.08, 0.06], tone: '#F08030', form: 'flat', role: 'light', emis: 120 }],
  steam: () => [{ id: 'st1', plane: 'play', outline: [[0.2, 0.2], [0.8, 0.2], [0.9, 0.8], [0.1, 0.8]], tone: '#E8E0D8', form: 'flat', role: 'mass', transl: 0.7, cast: 'none' }],
};
for (const light of ['lit', 'dim']) add(`f6_hall_${light}`, corridor({ pal: 'boiler', light, extra: [...P.pipes(bo), S6.sign(0.48)] }));
add('f6_trap_lit', corridor({ pal: 'boiler', light: 'lit', backDoor: false, extra: [...P.pipes(bo), ...S6.steam()], lampsExtra: [{ x: 0.5, y: 0.5, radius: 0.7, color: '#F8E0C0', plane: 'play' }] }));
for (const light of ['dim', 'dark']) add(`f6_valve_${light}`, corridor({ pal: 'boiler', light, backDoor: false, extra: [...S6.valve(), ...P.pipes(bo)] }));
add('f6_boiler_dim', corridor({ pal: 'boiler', light: 'dim', backDoor: false, extra: [...S6.boiler(), S6.sign(0.7)], lampsExtra: [{ x: 0.5, y: 0.6, radius: 0.35, color: '#F08030', plane: 'mid' }] }));
add('f6_exit_dim', corridor({ pal: 'boiler', light: 'dim', backDoor: false, extra: [...S4.stairs(), S6.sign(0.48)] }));
add('f6_desmos', corridor({ pal: 'boiler', light: 'dim', backDoor: false, extra: [...S6.boiler()], lampsExtra: [{ x: 0.5, y: 0.6, radius: 0.35, color: '#F08030', plane: 'mid' }] }));

// 층 7 — 파티룸
const pt = PAL.party;
const BCOL = ['#D84040', '#E0C030', '#4070D0', '#40B060', '#D060B0', '#F08030'];
const S7 = {
  balloons: (n, seed, y0, y1, black) => Array.from({ length: n }, (_, i) => {
    const r = ((seed * 9301 + i * 49297) % 233280) / 233280, r2 = ((seed * 7 + i * 131) % 97) / 97;
    const x = 0.04 + r * 0.88, y = y0 + r2 * (y1 - y0), w = 0.035 + (i % 3) * 0.008;
    return { id: 'bal' + i, plane: 'play', box: [x, y, w, w * 2.2], kind: 'ellipse', tone: black && i === 3 ? '#141418' : BCOL[i % BCOL.length], form: { kind: 'round', of: 'sphere' }, role: 'mass', gloss: 0.6, cast: 'none', group: 'balloon' };
  }),
  banner: () => [{ id: 'ban', plane: 'mid', box: [0.4, 0.31, 0.2, 0.06], tone: '#E8E0C8', form: 'flat', role: 'accent' },
    { id: 'banS', plane: 'mid', box: [0.485, 0.325, 0.03, 0.03], tone: '#2A2018', form: 'flat', role: 'accent' }],
  table: () => [{ id: 'tbl', plane: 'play', outline: [[0.25, 0.64], [0.75, 0.64], [0.82, 0.8], [0.18, 0.8]], tone: '#F0E8E0', form: 'relief', pattern: { kind: 'weave', cell: 0.03 }, role: 'mass' },
    { id: 'cake', plane: 'play', box: [0.43, 0.54, 0.14, 0.1], tone: '#F0C0C8', form: { kind: 'round', of: 'cylinder' }, role: 'mass' },
    { id: 'candle', plane: 'play', box: [0.49, 0.5, 0.02, 0.04], tone: '#FFE080', form: 'flat', role: 'light', emis: 110 }],
  disco: () => [{ id: 'ball', plane: 'play', box: [0.46, 0.04, 0.08, 0.16], kind: 'ellipse', tone: '#C8C8D0', form: { kind: 'round', of: 'sphere' }, pattern: { kind: 'tiles', cell: 0.02 }, role: 'mass', gloss: 0.9 }],
  slide: () => [{ id: 'slide', plane: 'play', outline: [[0.36, 0.5], [0.64, 0.5], [0.8, 0.95], [0.2, 0.95]], tone: '#E07030', form: { kind: 'plane', pitch: 50, horizon: 0.5 }, pattern: { kind: 'streaks', cell: 0.04 }, role: 'mass', gloss: 0.5 },
    { id: 'hole', plane: 'play', outline: [[0.42, 0.78], [0.58, 0.78], [0.62, 0.9], [0.38, 0.9]], tone: '#0A0808', form: 'flat', role: 'opening' }],
};
add('f7_party_lit', corridor({ pal: 'party', light: 'lit', extra: [...S7.banner(), ...S7.balloons(8, 3, 0.02, 0.2)] }));
add('f7_balloon_lit', corridor({ pal: 'party', light: 'lit', backDoor: false, extra: [...S7.balloons(16, 7, 0.55, 0.85, true), ...S7.balloons(6, 11, 0.02, 0.18)] }));
for (const light of ['lit', 'dim']) add(`f7_hall_${light}`, corridor({ pal: 'party', light, extra: [P.doorL(pt), P.doorR(pt), ...S7.disco()] }));
add('f7_slide_dim', corridor({ pal: 'party', light: 'dim', backDoor: false, extra: [...S7.slide()] }));
add('f7_partygoer', corridor({ pal: 'party', light: 'dim', extra: [...S7.table(), ...S7.balloons(5, 5, 0.02, 0.15)] }));

// 도서관 · 아케이드
const S8 = {
  shelves: () => [
    { id: 'shL', plane: 'play', outline: [[0.0, 0.05], [0.3, 0.22], [0.3, 0.78], [0.0, 0.95]], tone: '#6A4A2A', form: { kind: 'plane', yaw: 65, ridged: { along: 'v', period: 0.05, profile: 'step' } }, pattern: { kind: 'boards', cell: 0.012 }, role: 'mass' },
    { id: 'shR', plane: 'play', outline: [[1.0, 0.05], [0.7, 0.22], [0.7, 0.78], [1.0, 0.95]], tone: '#62442A', form: { kind: 'plane', yaw: -65, ridged: { along: 'v', period: 0.05, profile: 'step' } }, pattern: { kind: 'boards', cell: 0.012 }, role: 'mass' },
  ],
  tv: () => [{ id: 'tv', plane: 'mid', box: [0.42, 0.44, 0.16, 0.16], tone: '#2A2A2A', form: 'relief', role: 'mass' },
    { id: 'scr', plane: 'mid', box: [0.44, 0.46, 0.12, 0.1], tone: '#C8D0B0', form: 'flat', role: 'light', emis: 90 },
    { id: 'pc', plane: 'play', box: [0.74, 0.52, 0.12, 0.14], tone: '#B8B4A0', form: 'relief', role: 'mass' },
    { id: 'pcs', plane: 'play', box: [0.755, 0.54, 0.09, 0.07], tone: '#40C070', form: 'flat', role: 'light', emis: 80 }],
  machines: () => [0, 1, 2].flatMap((i) => [
    { id: 'mL' + i, plane: 'play', box: [0.02 + i * 0.1, 0.34 + i * 0.05, 0.07, 0.4 - i * 0.07], tone: '#3A2A50', form: 'relief', role: 'mass', group: 'mach' },
    { id: 'sL' + i, plane: 'play', box: [0.03 + i * 0.1, 0.38 + i * 0.05, 0.05, 0.08 - i * 0.01], tone: ['#40E0D0', '#F060C0', '#F0D040'][i], form: 'flat', role: 'light', emis: 100, group: 'scr' },
    { id: 'mR' + i, plane: 'play', box: [0.91 - i * 0.1, 0.34 + i * 0.05, 0.07, 0.4 - i * 0.07], tone: '#3A2A50', form: 'relief', role: 'mass', group: 'mach' },
    { id: 'sR' + i, plane: 'play', box: [0.92 - i * 0.1, 0.38 + i * 0.05, 0.05, 0.08 - i * 0.01], tone: ['#F0D040', '#40E0D0', '#F060C0'][i], form: 'flat', role: 'light', emis: 100, group: 'scr' },
  ]),
};
for (const light of ['dim', 'dark']) add(`f8_library_${light}`, corridor({ pal: 'library', light, extra: [...S8.shelves()] }));
add('f8_vhs_dim', corridor({ pal: 'library', light: 'dim', backDoor: false, extra: [...S8.tv()], lampsExtra: [{ x: 0.5, y: 0.52, radius: 0.3, color: '#C8D0B0', plane: 'mid' }] }));
add('f8_arcade_lit', corridor({ pal: 'arcade', light: 'lit', extra: [...S8.machines(), { id: 'out', plane: 'mid', box: [0.47, 0.43, 0.06, 0.284], tone: '#F8F0E0', form: 'flat', role: 'light', emis: 110 }] }));
add('f8_librarian', corridor({ pal: 'library', light: 'dim', extra: [...S8.shelves()] }));

// 층 8 · 풀룸 (데이터 id 9) — 흰 타일, 미지근한 청록 물, 밀물(high) 때는 물이 벽 아래를 덮는다
const pl = PAL.pool;
const S9 = {
  water: (high, glow = '#3E8A94') => [{ id: 'water', plane: 'play', outline: high ? [[BX0 - 0.005, 0.716], [BX1 + 0.005, 0.716], [1, 0.84], [1, 1], [0, 1], [0, 0.84]] : [[BX0 - 0.02, 0.72], [BX1 + 0.02, 0.72], [0.86, 0.98], [0.14, 0.98]],
    tone: high ? '#2E7A84' : glow, form: { kind: 'plane', pitch: 70, horizon: 0.714 }, pattern: { kind: 'streaks', cell: 0.03 }, role: 'mass', gloss: 0.8, cast: 'none' }],
  ropes: () => [0.3, 0.5, 0.7].map((x, i) => ({ id: 'rope' + i, plane: 'play', outline: [[0.5 + (x - 0.5) * 0.3, 0.73], [0.5 + (x - 0.5) * 0.3 + 0.006, 0.73], [x + 0.012, 0.98], [x - 0.012, 0.98]], tone: ['#D84040', '#E8E0C8', '#4070D0'][i], form: 'flat', pattern: { kind: 'courses', cell: 0.02 }, role: 'accent', cast: 'none', group: 'rope' })),
  ducks: () => [[0.3, 0.8], [0.42, 0.86], [0.6, 0.82], [0.7, 0.9], [0.52, 0.76]].map(([x, y], i) => ({ id: 'duck' + i, plane: 'play', box: [x, y, 0.035, 0.05], kind: 'ellipse', tone: '#E8C030', form: { kind: 'round', of: 'sphere' }, role: 'mass', cast: 'none', group: 'duck' })),
  board: () => [{ id: 'dive', plane: 'play', outline: [[0.36, 0.56], [0.64, 0.56], [0.6, 0.6], [0.4, 0.6]], tone: '#E8E4D8', form: 'relief', role: 'mass' },
    { id: 'ladderL', plane: 'play', box: [0.37, 0.6, 0.012, 0.14], tone: '#B8C0C0', form: { kind: 'round', of: 'cylinder' }, role: 'mass' }],
  pump: () => [{ id: 'pumpA', plane: 'play', outline: [[0.0, 0.36], [0.24, 0.42], [0.24, 0.84], [0.0, 0.92]], tone: '#5A7A80', form: 'relief', pattern: { kind: 'panels', cell: 0.05 }, role: 'mass' },
    { id: 'panelP', plane: 'mid', box: [0.44, 0.4, 0.12, 0.2], tone: '#4A5A60', form: 'flat', pattern: { kind: 'panels', cell: 0.04 }, role: 'mass' },
    { id: 'panelS', plane: 'mid', box: [0.46, 0.43, 0.08, 0.05], tone: '#7FC7A0', form: 'flat', role: 'light', emis: 95 }],
  drain: () => [{ id: 'grate', plane: 'play', outline: [[0.4, 0.8], [0.6, 0.8], [0.64, 0.92], [0.36, 0.92]], tone: '#2A3436', form: { kind: 'flat', ridged: { along: 'u', period: 0.02, profile: 'step' } }, role: 'opening' }],
  beds: () => [[0.04, 0.66], [0.72, 0.66]].map(([x, y], i) => ({ id: 'bed' + i, plane: 'play', outline: [[x, y], [x + 0.22, y + 0.02], [x + 0.24, y + 0.12], [x - 0.01, y + 0.12]], tone: '#E8E0D0', form: 'relief', pattern: { kind: 'courses', cell: 0.02 }, role: 'mass', group: 'bed' })),
  showers: () => [0.12, 0.22, 0.78, 0.88].map((x, i) => ({ id: 'sh' + i, plane: 'play', box: [x, 0.2, 0.02, 0.04], tone: '#B8C0C0', form: { kind: 'round', of: 'sphere' }, role: 'accent', group: 'sh' })),
  shadow: () => [{ id: 'shadow', plane: 'play', outline: [[0.3, 0.8], [0.45, 0.76], [0.62, 0.78], [0.74, 0.84], [0.66, 0.9], [0.48, 0.92], [0.34, 0.88]], tone: '#1C4C56', form: 'flat', role: 'mass', cast: 'none' }],
};
for (const light of ['lit', 'high']) {
  const L = 'lit', hi = light === 'high';
  add(`f9_pool_${light}`, corridor({ pal: 'pool', light: L, extra: [...S9.water(hi)] }));
  add(`f9_lanes_${light}`, corridor({ pal: 'pool', light: L, backDoor: false, extra: [...S9.water(hi), ...(hi ? [] : S9.ropes())] }));
  add(`f9_dive_${light}`, corridor({ pal: 'pool', light: L, backDoor: false, extra: [...S9.water(hi, '#2A6A78'), ...S9.board()] }));
}
add('f9_kiddie_lit', corridor({ pal: 'pool', light: 'lit', extra: [...S9.water(false, '#5AB0B8'), ...S9.ducks()] }));
add('f9_shower_lit', corridor({ pal: 'pool', light: 'lit', extra: [...S9.showers()] }));
add('f9_lounge_lit', corridor({ pal: 'pool', light: 'lit', extra: [...S9.beds(), ...S9.water(false)] }));
add('f9_pump_lit', corridor({ pal: 'pool', light: 'lit', backDoor: false, extra: [...S9.pump()], lampsExtra: [{ x: 0.5, y: 0.46, radius: 0.25, color: '#7FC7A0', plane: 'mid' }] }));
add('f9_drain_lit', corridor({ pal: 'pool', light: 'lit', backDoor: false, extra: [...S9.drain()] }));
add('f9_shadow', corridor({ pal: 'pool', light: 'dim', backDoor: false, extra: [...S9.water(true, '#2A6A78'), ...S9.shadow()] }));

// 층 9 · 동굴 (데이터 id 10) — 흉내 내는 것이 글씨를 연습하던 굴
const cv = PAL.cave;
const caveLamp = (r = 0.65) => ({ lamps: 'none', backDoor: false, lampsExtra: [{ x: 0.5, y: 0.08, radius: r, color: '#B8946A', plane: 'play' }] });
const tunnel = { id: 'tunnel', plane: 'mid', outline: [[0.44, 0.714], [0.44, 0.5], [0.47, 0.44], [0.53, 0.44], [0.56, 0.5], [0.56, 0.714]], tone: '#080604', form: 'flat', role: 'opening' };
const S10 = {
  rocks: () => [
    { id: 'rkL', plane: 'play', outline: [[0.0, 0.1], [0.2, 0.3], [0.26, 0.55], [0.18, 0.8], [0.0, 0.95]], tone: '#3E342A', form: 'relief', pattern: { kind: 'marks', cell: 0.06 }, role: 'mass', group: 'rock' },
    { id: 'rkR', plane: 'play', outline: [[1.0, 0.05], [0.84, 0.26], [0.78, 0.5], [0.86, 0.78], [1.0, 0.92]], tone: '#433830', form: 'relief', pattern: { kind: 'marks', cell: 0.06 }, role: 'mass', group: 'rock' },
  ],
  fork: () => [{ id: 'holeA', plane: 'mid', outline: [[0.38, 0.4], [0.44, 0.36], [0.47, 0.5], [0.46, 0.714], [0.39, 0.714]], tone: '#080604', form: 'flat', role: 'opening', group: 'hole' },
    { id: 'holeB', plane: 'mid', outline: [[0.55, 0.46], [0.61, 0.44], [0.62, 0.6], [0.6, 0.714], [0.54, 0.714]], tone: '#080604', form: 'flat', role: 'opening', group: 'hole' }],
  lake: () => [{ id: 'lake', plane: 'play', outline: [[0.2, 0.74], [0.8, 0.74], [0.96, 0.98], [0.04, 0.98]], tone: '#141E22', form: { kind: 'plane', pitch: 70, horizon: 0.714 }, pattern: { kind: 'streaks', cell: 0.04 }, role: 'mass', gloss: 0.9, cast: 'none' }],
  papers: () => [[0.04, 0.3], [0.1, 0.42], [0.05, 0.56], [0.14, 0.62], [0.8, 0.28], [0.88, 0.4], [0.82, 0.54], [0.9, 0.6], [0.44, 0.42], [0.52, 0.5]].map(([x, y], i) => ({ id: 'pp' + i, plane: i >= 8 ? 'mid' : 'play', box: [x, y, 0.045, 0.07], tone: '#D8D0BC', form: 'flat', pattern: { kind: 'marks', cell: 0.015 }, role: 'accent', group: 'paper' })),
  crack: () => [{ id: 'crack', plane: 'mid', outline: [[0.49, 0.3], [0.51, 0.3], [0.53, 0.5], [0.52, 0.714], [0.48, 0.714], [0.47, 0.5]], tone: '#E8D8B0', form: 'flat', role: 'light', emis: 70 }],
};
for (const light of ['dim', 'dark']) add(`f10_cave_${light}`, corridor({ pal: 'cave', light, ...caveLamp(), extra: [...S10.rocks(), tunnel] }));
add('f10_fork_dim', corridor({ pal: 'cave', light: 'dim', ...caveLamp(), extra: [...S10.rocks(), ...S10.fork()] }));
add('f10_lake_dark', corridor({ pal: 'cave', light: 'dark', ...caveLamp(), extra: [...S10.rocks(), ...S10.lake()] }));
add('f10_lake_dim', corridor({ pal: 'cave', light: 'dim', ...caveLamp(), extra: [...S10.rocks(), ...S10.lake()] }));
add('f10_practice_dim', corridor({ pal: 'cave', light: 'dim', ...caveLamp(0.8), extra: [...S10.papers()] }));
add('f10_crack_dim', corridor({ pal: 'cave', light: 'dim', lamps: 'none', backDoor: false, extra: [...S10.rocks(), ...S10.crack()], lampsExtra: [{ x: 0.5, y: 0.5, radius: 0.45, color: '#E8D8B0', plane: 'mid' }] }));
add('f10_skinstealer', corridor({ pal: 'cave', light: 'dim', ...caveLamp(0.8), extra: [...S10.papers(), E.skinstealer()] }));

// ── 쓰기 ──
const filter = process.argv[2] ? new RegExp(process.argv[2]) : null;
mkdirSync(path.join(OUT, 'briefs'), { recursive: true });
mkdirSync(path.join(OUT, 'plans'), { recursive: true });
let n = 0;
for (const [name, brief] of Object.entries(SCENES)) {
  if (filter && !filter.test(name)) continue;
  const bf = path.join(OUT, 'briefs', `${name}.json`), pf = path.join(OUT, 'plans', `${name}.json`);
  writeFileSync(bf, JSON.stringify(brief, null, 1));
  try {
    execFileSync('node', [path.join(S, 'scripts/refkit.mjs'), 'plan', '--brief', bf, '--out', pf], { stdio: 'pipe' });
  } catch (e) { console.error(name, String(e.stdout || ''), String(e.stderr || '')); }
  n++;
}
writeFileSync(path.join(OUT, 'scene-list.json'), JSON.stringify([...Object.keys(SCENES), 'f2_smiler_many']));
console.log(`briefs: ${n}`);
