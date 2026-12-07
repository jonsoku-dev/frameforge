import {useId, type ReactNode} from 'react';
import {rng, spring, springTokens} from 'frameforge';
import {assertCssValue} from '../css-values';

/** 먹빛, 청록, 분홍, 보라, 호박색 네온 팔레트.
 * @example neon.cyan
 */
export const neon = {black: '#040611', ink: '#091527', cyan: '#57eaff', ice: '#e1faff', violet: '#b594ff', pink: '#ff71bf', amber: '#ffb476'};

/** 1440×810 SVG 캔버스. 중앙의 glowColor에서 midColor를 거쳐 가장자리의 background로 어두워짐.
 * @example <StyleCanvas />
 */
export function StyleCanvas({children, glowColor = '#1f284c', midColor = '#10182e', background = neon.black}: {
  children?: ReactNode; glowColor?: string; midColor?: string; background?: string;
}) {
  const field = useId();
  return <svg viewBox="0 0 1440 810" width="100%" height="100%" style={{display: 'block'}}>
    <defs>
      <radialGradient id={field} cx=".54" cy=".63" r=".66">
        <stop stopColor={glowColor} />
        <stop offset=".56" stopColor={midColor} />
        <stop offset="1" stopColor={background} />
      </radialGradient>
    </defs>
    <rect width="1440" height="810" fill={'url(#' + field + ')'} />
    {children}
  </svg>;
}

const skyRandom = rng('glow-sky');
const stars = Array.from({length: 144}, () => ({
  x: skyRandom() * 1480, y: 16 + skyRandom() * 775, r: .45 + skyRandom() * 1.65, energy: .18 + skyRandom() * .52,
}));

/** 프레임에 따라 천천히 반짝이는 별밭.
 * @example <StarField frame={frame} />
 */
export function StarField({shift = 0, opacity = 1, frame = 0}: {shift?: number; opacity?: number; frame?: number}) {
  return <g transform={'translate(' + shift + ' 0)'} opacity={opacity}>
    {stars.map(({x, y, r, energy}, i) => <circle key={i} cx={x} cy={y + Math.sin(frame * .017 + i) * (i % 4 + 1)}
      r={r} fill={i % 7 === 0 ? neon.amber : neon.ice} opacity={energy * (.72 + .28 * Math.sin(frame * .047 + i))} />)}
  </g>;
}

/** SVG 경로에 지정 색으로 발광 테두리와 중심선을 그림. wobble은 선의 흔들림 크기(SVG 단위).
 * @example <NeonStroke d="M300 340Q530 120 780 270" color="#ff71bf" wobble={3} frame={frame} />
 */
export function NeonStroke({d, color = neon.cyan, width = 2, draw = 1, opacity = 1, glow = 1, coreColor = neon.ice, wobble = 0, frame = 0}: {
  d: string; color?: string; width?: number; draw?: number; opacity?: number; glow?: number; coreColor?: string; wobble?: number; frame?: number;
}) {
  const filter = useId();
  assertCssValue('NeonStroke coreColor', 'color', coreColor, 'a CSS color string');
  if (!Number.isFinite(wobble) || wobble < 0) throw new Error('NeonStroke wobble is invalid. Expected a finite nonnegative number.');
  if (!Number.isFinite(frame)) throw new Error('NeonStroke frame is invalid. Expected a finite frame number.');
  if (draw <= 0) return null;
  const line = {d, pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - Math.min(draw, 1)};
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={opacity}>
    {wobble > 0 && <defs>
      <filter id={filter} filterUnits="userSpaceOnUse" x="-360" y="-220" width="2160" height="1250">
        <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves={2} seed={7} />
        <feDisplacementMap in="SourceGraphic" scale={wobble * (1 + .25 * Math.sin(frame * .26))} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>}
    <g filter={wobble > 0 ? 'url(#' + filter + ')' : undefined}>
      {glow > 0 && <g stroke={color} opacity={glow}>
        {[7, 5.5, 4.25, 3.2, 2.5].map((spread, i) => <path key={spread} {...line}
          strokeWidth={width * spread} opacity={.025 + i * .025} />)}
      </g>}
      <path {...line} stroke={color} strokeWidth={width * 1.85} opacity={.82} />
      <path {...line} stroke={coreColor} strokeWidth={width * .66} opacity={.84} />
    </g>
  </g>;
}

/** 발광하는 SVG 글자. fontFamily로 손글씨나 제목용 글꼴을 지정.
 * @example <NeonText x={110} y={150} text="Night Tide" color="#ff71bf" fontFamily="cursive" />
 */
export function NeonText({x, y, text, size = 68, color = neon.pink, fontFamily = 'cursive'}: {
  x: number; y: number; text: string; size?: number; color?: string; fontFamily?: string;
}) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('NeonText x and y are invalid. Expected finite coordinates.');
  if (typeof text !== 'string') throw new Error('NeonText text is invalid. Expected a string.');
  if (!Number.isFinite(size) || size <= 0) throw new Error('NeonText size is invalid. Expected a finite positive number.');
  assertCssValue('NeonText color', 'color', color, 'a CSS color string');
  assertCssValue('NeonText fontFamily', 'font-family', fontFamily, 'a CSS font-family string');
  return <text x={x} y={y} fontSize={size} fontFamily={fontFamily} fill={neon.ice} stroke={color}
    strokeWidth={size * .035} paintOrder="stroke" strokeLinejoin="round"
    style={{filter: `drop-shadow(0 0 ${size * .07}px ${color}) drop-shadow(0 0 ${size * .15}px ${color})`}}>{text}</text>;
}

/** SVG 경로를 따라 움직이는 짧은 빛.
 * @example <NeonPulse d="M300 400H850" phase={0.4} />
 */
export function NeonPulse({d, phase, color = neon.ice, width = 3.5, length = .16, opacity = 1}: {
  d: string; phase: number; color?: string; width?: number; length?: number; opacity?: number;
}) {
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round"
    pathLength={1} strokeDasharray={[length, 1 - length].join(' ')} strokeDashoffset={-phase} opacity={opacity} />;
}

/** 지정 좌표에 작은 광점과 후광을 그림.
 * @example <NeonDot x={620} y={350} />
 */
export function NeonDot({x, y, radius = 2, color = neon.ice, opacity = 1}: {
  x: number; y: number; radius?: number; color?: string; opacity?: number;
}) {
  const id = useId();
  return <g opacity={opacity}>
    <defs><radialGradient id={id}><stop stopColor={color} stopOpacity=".86" />
      <stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient></defs>
    <circle cx={x} cy={y} r={radius * 5} fill={'url(#' + id + ')'} />
    <circle cx={x} cy={y} r={radius} fill={color} />
    <circle cx={x} cy={y} r={radius * .48} fill={neon.ice} />
  </g>;
}

/** 선이 그려진 비율 0–1을 반환. delay는 시작 프레임, intensity는 남은 미완성 비율의 배율.
 * @example neonDraw({frame, fps, delay: 12})
 */
export function neonDraw({frame, fps, delay = 0, intensity = 1}: {frame: number; fps: number; delay?: number; intensity?: number}) {
  const drawn = spring({frame, fps, delay, config: springTokens.gentle});
  return Math.max(0, Math.min(1, 1 - (1 - drawn) * intensity));
}

/** 지정 프레임부터 SVG 경로를 스프링으로 그림.
 * @example <NeonTrace d="M300 450Q530 200 780 370" frame={frame} fps={fps} from={12} />
 */
export function NeonTrace({frame, fps, from, intensity = 1, ...line}: Omit<Parameters<typeof NeonStroke>[0], 'draw' | 'frame'> & {
  frame: number; fps: number; from: number; intensity?: number;
}) {
  return <NeonStroke {...line} frame={frame} draw={neonDraw({frame, fps, delay: from, intensity})} />;
}

/** 수평선 부근에 퍼지는 색 안개.
 * @example <NeonHaze />
 */
export function NeonHaze({y = 565, color = neon.violet}: {y?: number; color?: string}) {
  const id = useId();
  return <g>
    <defs><radialGradient id={id} cx=".5" cy=".5" r=".5">
      <stop stopColor={color} stopOpacity=".24" />
      <stop offset="1" stopColor={color} stopOpacity="0" />
    </radialGradient></defs>
    <ellipse cx="720" cy={y} rx="970" ry="250" fill={'url(#' + id + ')'} />
  </g>;
}

/** 깊이에 따라 이동하는 원경 윤곽선.
 * @example <NeonContours paths={["M0 650L650 480L1440 650"]} frame={frame} />
 */
export function NeonContours({paths, frame, depth = 1, color = neon.violet}: {
  paths: readonly string[]; frame: number; depth?: number; color?: string;
}) {
  return <g transform={`translate(${-frame * depth * .23} ${Math.sin(frame * .024) * depth * 4})`} fill="none" stroke={color}>
    {paths.map(d => <g key={d}>
      <path d={d} strokeWidth={8 * depth} opacity=".14" />
      <path d={d} strokeWidth={1.9 * depth} opacity=".72" />
      <path d={d} transform={`translate(10 ${16 * depth})`} strokeWidth={depth} opacity=".32" strokeDasharray="85 17 22 30" />
    </g>)}
  </g>;
}

/** travel은 여정 진행도 0–1, arrival은 도착 프레임. 기본 도착점은 마지막 1초의 시작.
 * @example neonJourney({frame, fps, durationInFrames, from: 12})
 */
export function neonJourney({frame, fps, durationInFrames, from = 0}: {
  frame: number; fps: number; durationInFrames: number; from?: number;
}) {
  const arrival = Math.max(from + 1, durationInFrames - fps);
  const t = Math.max(0, Math.min(1, (frame - from) / (arrival - from)));
  return {travel: t * t * (3 - 2 * t), arrival};
}

/** 도착 좌표를 밝히는 타원형 빛과 고리.
 * @example <NeonArrival x={900} y={580} />
 */
export function NeonArrival({x, y, rx = 160, ry = 65, progress = 1, color = neon.amber}: {
  x: number; y: number; rx?: number; ry?: number; progress?: number; color?: string;
}) {
  const light = useId();
  return <g transform={`translate(${x} ${y})`} opacity={.22 + .78 * progress}>
    <defs><radialGradient id={light}>
      <stop stopColor={color} stopOpacity=".65" />
      <stop offset="1" stopColor={color} stopOpacity="0" />
    </radialGradient></defs>
    <ellipse rx={rx} ry={ry} fill={`url(#${light})`} />
    <ellipse rx={rx * .78} ry={ry * .62} fill="none" stroke={color} strokeWidth="1.8" opacity={.34 + .26 * progress} />
    <ellipse rx={rx * .91} ry={ry * .82} fill="none" stroke={color} strokeWidth="1" strokeDasharray="2 13" opacity=".52" />
  </g>;
}

/** 벽의 색 조명이나 수면의 번짐과 가로 반사선을 그립니다.
 * @example <NeonLight x={900} y={580} rx={120} ry={35} color="#ffbb64" surface="reflection" />
 */
export function NeonLight({x, y, rx, ry, color, opacity = .5, surface = 'wash'}: {
  x: number; y: number; rx: number; ry: number; color: string; opacity?: number; surface?: 'wash' | 'reflection';
}) {
  const light = useId();
  if (surface !== 'wash' && surface !== 'reflection') {
    throw new Error(`NeonLight surface "${surface}" is invalid. Allowed values: wash, reflection.`);
  }
  return <g transform={`translate(${x} ${y})`} opacity={opacity}>
    <defs><radialGradient id={light}>
      <stop stopColor={color} stopOpacity=".8" />
      <stop offset=".43" stopColor={color} stopOpacity=".32" />
      <stop offset="1" stopColor={color} stopOpacity="0" />
    </radialGradient></defs>
    <ellipse rx={rx} ry={ry} fill={`url(#${light})`} />
    {surface === 'reflection' && <g stroke={color} strokeLinecap="round" fill="none">
      <path d={`M${-.45 * rx} ${-.26 * ry}h${.24 * rx}m${.08 * rx} 0h${.33 * rx}M${-.62 * rx} 0h${.32 * rx}m${.14 * rx} 0h${.54 * rx}`}
        opacity=".5" strokeWidth="2" />
      <path d={`M${-.31 * rx} ${.31 * ry}h${.65 * rx}M${-.48 * rx} ${.57 * ry}h${.2 * rx}m${.17 * rx} 0h${.29 * rx}`}
        opacity=".28" strokeWidth="1.25" />
    </g>}
  </g>;
}

/** 지평선을 기준으로 흐르는 원근 격자.
 * @example <NeonGrid frame={frame} />
 */
export function NeonGrid({frame, horizon = 533, focus = 720, color = neon.violet}: {
  frame: number; horizon?: number; focus?: number; color?: string;
}) {
  const rays = Array.from({length: 15}, (_, i) => `M${focus} ${horizon}L${i * 200 - 680} 810`).join('');
  const rows = Array.from({length: 12}, (_, i) => {
    const distance = ((i + frame * .018) % 12) / 12;
    const y = horizon + (810 - horizon) * distance ** 2;
    return <path key={i} d={`M0 ${y}H1440`} strokeOpacity={.12 + distance * .48} />;
  });
  return <g fill="none" stroke={color} strokeWidth="1.3" opacity=".42">
    <path d={rays} opacity=".56" />
    <path d={`M0 ${horizon}H1440`} strokeWidth="3" />
    {rows}
  </g>;
}

/** 기울어진 타원 궤도와 그려지는 궤도선.
 * @example <NeonOrbit x={600} y={350} rx={230} ry={84} frame={frame} fps={fps} />
 */
export function NeonOrbit({x, y, rx, ry, tilt = 0, frame, fps, from = 0, color = neon.violet}: {
  x: number; y: number; rx: number; ry: number; tilt?: number; frame: number; fps: number; from?: number; color?: string;
}) {
  const arc = `M${-rx} 0a${rx} ${ry} 0 1 1 ${rx * 2} 0a${rx} ${ry} 0 1 1 ${-rx * 2} 0`;
  return <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <ellipse rx={rx} ry={ry} fill="none" stroke={color} strokeWidth="1.4" opacity=".28" />
    <NeonTrace d={arc} frame={frame} fps={fps} from={from} color={color} width={1.85} opacity={.64} glow={0} />
  </g>;
}
