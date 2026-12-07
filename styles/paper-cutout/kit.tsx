import {useId, type ReactNode} from 'react';
import {rng, spring, springTokens} from 'frameforge';
import {validCssValue} from '../css-values';

function assertPalette(name: string, value: unknown, count: number) {
  if (!Array.isArray(value) || value.length !== count || Array.from(value).some(color => !validCssValue('color', color))) {
    throw new Error(`${name} is invalid. Expected an array of ${count} CSS color strings.`);
  }
}

/** 종이 풍경과 피사체의 기본 팔레트.
 * @example paper.ivory
 */
export const paper = {
  sky: '#a95377', horizon: '#ffbd88', sun: '#ffe2a5',
  cloud: '#ffd3a3', rose: '#dc8f91', lilac: '#a67498',
  plum: '#653d70', ink: '#222344', ocean: '#14476e',
  blue: '#286790', teal: '#549aa9', ivory: '#fff1c3',
};

const randomFiber = rng('paper-fibers');
const fibers = Array.from({length: 480}, () => {
  const x = randomFiber() * 168;
  const y = randomFiber() * 168;
  return {x, y, reach: 0.8 + randomFiber() * 2.4, slant: randomFiber() - 0.45, dark: randomFiber() > 0.45};
});

const skies = {
  sunset: {top: paper.sky, middle: '#ed8b82', horizon: paper.horizon, light: paper.sun},
  day: {top: '#4eaddc', middle: '#9dddf0', horizon: '#f9efcf', light: '#fff6c9'},
  night: {top: '#161b42', middle: '#34385f', horizon: '#635b84', light: '#edeaff'},
  snow: {top: '#8097ac', middle: '#b9cad5', horizon: '#e8eff0', light: null},
};

/** 1440×810 하늘과 종이 섬유. 인자 없이 쓰면 흐린 하늘(snow), sun을 주면 기본 하늘은 노을(sunset). skyColors는 위·중간·수평선 색.
 * @example <StyleCanvas />
 */
export function StyleCanvas({children, sun, skyPalette = sun ? 'sunset' : 'snow', skyColors, sunRadius = 112}: {
  children?: ReactNode;
  sun?: readonly [number, number];
  skyPalette?: keyof typeof skies;
  skyColors?: readonly [string, string, string];
  sunRadius?: number;
}) {
  const id = useId();
  if (!Object.hasOwn(skies, skyPalette)) {
    throw new Error(`StyleCanvas skyPalette "${skyPalette}" is invalid. Allowed values: ${Object.keys(skies).join(', ')}.`);
  }
  if (skyColors !== undefined) assertPalette('StyleCanvas skyColors', skyColors, 3);
  const palette = skies[skyPalette];
  const [top, middle, horizon] = skyColors ?? [palette.top, palette.middle, palette.horizon];
  const sky = id + '-sky';
  const grain = id + '-grain';
  return <svg viewBox="0 0 1440 810" width="100%" height="100%" style={{display: 'block'}}>
    <defs>
      <linearGradient id={sky} x2="0%" y2="100%">
        <stop stopColor={top} />
        <stop offset=".58" stopColor={middle} />
        <stop offset="1" stopColor={horizon} />
      </linearGradient>
      <pattern id={grain} width="168" height="168" patternUnits="userSpaceOnUse">
        {fibers.map(({x, y, reach, slant, dark}, i) => <path key={i} d={['M', x, y, 'l', reach, reach * slant].join(' ')}
          stroke={dark ? '#312447' : '#fff2d5'} strokeWidth={.72} opacity={dark ? .19 : .32} />)}
      </pattern>
    </defs>
    <path d="M0 0H1440V810H0Z" fill={'url(#' + sky + ')'} />
    {sun && palette.light && <PaperSun x={sun[0]} y={sun[1]} radius={sunRadius} color={palette.light} />}
    {children}
    <path d="M0 0H1440V810H0Z" fill={'url(#' + grain + ')'} pointerEvents="none" />
  </svg>;
}

/** 지정한 위치와 크기로 태양이나 달을 그림.
 * @example <PaperSun x={250} y={160} />
 */
export function PaperSun({x, y, radius = 112, color = paper.sun}: {x: number; y: number; radius?: number; color?: string}) {
  return <g>
    <circle cx={x} cy={y} r={radius * 1.41} fill={color} opacity=".13" />
    <circle cx={x} cy={y} r={radius * 1.19} fill={color} opacity=".24" />
    <circle cx={x + 2} cy={y + 5} r={radius} fill="#b56978" opacity=".48" />
    <circle cx={x} cy={y} r={radius} fill={color} />
  </g>;
}

/** SVG 경로에 색지 단면과 두께를 더함.
 * @example <PaperPiece d="M100 120L230 110L210 215Z" fill="#976477" />
 */
export function PaperPiece({d, fill, edge = paper.ivory, depth = 5}: {d: string; fill: string; edge?: string; depth?: number}) {
  return <>
    <path d={d} fill={paper.ink} opacity={Math.min(.31, .12 + depth * .017)} transform={'translate(' + depth * .72 + ' ' + depth * 1.65 + ')'} />
    <path d={d} fill={edge} transform={'translate(0 ' + depth + ')'} />
    <path d={d} fill={fill} />
  </>;
}

/** 겹친 종이 구름. colors는 뒷면·뒷면 단면·앞면·앞면 단면·하이라이트의 순서.
 * @example <CloudBank x={180} y={100} />
 */
export function CloudBank({x, y, scale = 1, flip = false, colors = [paper.rose, '#985d85', paper.cloud, '#ec9e93', paper.ivory]}: {
  x: number; y: number; scale?: number; flip?: boolean; colors?: readonly [string, string, string, string, string];
}) {
  assertPalette('CloudBank colors', colors, 5);
  const [back, backEdge, front, frontEdge, highlight] = colors;
  return <g transform={`translate(${x + (flip ? 315 * scale : 0)} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
    <PaperPiece d="M-22 126Q-5 74 61 80Q87 26 133 35Q173 37 186 68Q224 45 253 77Q286 74 309 114Q328 152 298 158Q263 169 221 160Q177 184 132 172Q95 178 73 165Q0 181 -22 151Z" fill={back} edge={backEdge} />
    <PaperPiece d="M-27 145Q8 110 61 122Q80 68 127 71Q163 72 178 103Q203 87 225 101Q261 92 280 128Q303 130 330 153Q344 178 299 185Q244 189 228 177Q184 202 142 187Q98 197 72 185Q-1 197 -27 171Z" fill={front} edge={frontEdge} />
    <path d="M30 129Q72 134 89 105Q105 81 139 85Q121 93 112 109Q91 147 30 134Z" fill={highlight} opacity=".74" />
  </g>;
}

/** 바람이나 물의 흐름을 나타내는 종이 곡선.
 * @example <PaperWake x={500} y={430} fill="#badafa" />
 */
export function PaperWake({x, y, fill, scale = 1}: {x: number; y: number; fill: string; scale?: number}) {
  return <g transform={['translate(', x, ' ', y, ') scale(', scale, ')'].join(' ')} fill={fill}>
    <path d="M0 4Q63 -11 141 8Q67 1 0 10Z" opacity=".82" />
    <path d="M64 27Q123 9 187 17Q117 15 64 30Z" opacity=".62" />
  </g>;
}

/** rise는 종이 레이어 안착 진행도, travel은 duration초 동안 이동한 비율 0–1, bob은 피사체의 흔들림 값.
 * @example paperDrift({frame, fps, duration: 8, intensity: 1}).bob
 */
export function paperDrift({frame, fps, duration, intensity}: {frame: number; fps: number; duration: number; intensity: number}) {
  const time = frame / fps;
  return {
    rise: spring({frame, fps, config: springTokens.slow}),
    travel: Math.max(0, Math.min(1, time / duration)),
    bob: Math.sin(time * 1.43) * intensity,
  };
}

/** 깊이에 비례해 가로와 세로로 이동. 세로 이동을 끄려면 verticalTravel과 lift를 0으로 설정.
 * @example <PaperLayer depth={0.5} travel={0.4}><circle cx={420} cy={280} r={26} /></PaperLayer>
 */
export function PaperLayer({children, depth, travel, rise = 1, sweep = 180, lift = 0, verticalTravel = 24}: {
  children: ReactNode; depth: number; travel: number; rise?: number; sweep?: number; lift?: number; verticalTravel?: number;
}) {
  const x = depth * sweep * (.52 - travel);
  const y = depth * (lift * (1 - rise) + verticalTravel * travel);
  return <g transform={`translate(${x} ${y})`}>{children}</g>;
}

const terrain = {
  hill: 'M-360 174Q-75 68 100 122Q303 184 516 102Q702 31 879 84Q1024 130 1171 100Q1450 33 1800 137',
  dune: 'M-360 201Q-66 99 89 161Q193 207 329 78Q430 -4 537 111Q678 211 906 100Q1057 35 1213 146Q1395 247 1800 114',
  wave: 'M-360 156Q-164 89 33 154T425 148T826 118T1242 148T1800 120',
};

/** 단면이 보이는 언덕, 물결, 모래 언덕 레이어.
 * @example <PaperTerrain y={600} fill="#718068" edge="#425548" />
 */
export function PaperTerrain({y, fill, edge, form = 'hill', depth = 6, height = 1, flip = false}: {
  y: number; fill: string; edge: string; form?: keyof typeof terrain; depth?: number; height?: number; flip?: boolean;
}) {
  if (!Object.hasOwn(terrain, form)) {
    throw new Error(`PaperTerrain form "${form}" is invalid. Allowed values: ${Object.keys(terrain).join(', ')}.`);
  }
  return <g transform={`translate(${flip ? 1440 : 0} ${y}) scale(${flip ? -1 : 1} ${height})`}>
    <PaperPiece d={terrain[form] + 'V1060H-360Z'} fill={fill} edge={edge} depth={depth} />
  </g>;
}
