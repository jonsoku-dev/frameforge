import {Fragment, type CSSProperties, type ReactNode} from 'react';
import {cancelRender, spring, springTokens, staticFile} from 'frameforge';
import {loadFont} from '@/packages/fonts';
import {assertCssValue} from '../css-values';

function assertSize(name: string, value: number, minimum: 'positive' | 'nonnegative' = 'positive') {
  if (!Number.isFinite(value) || value < 0 || (minimum === 'positive' && value === 0)) {
    throw new Error(`${name} is invalid. Expected a finite ${minimum} number.`);
  }
}

/** 대시보드 팔레트와 글꼴 설정.
 * @example bento.ink
 */
export const bento = {
  background: '#f2f3eb', card: '#fcfdf8', tinted: '#e8eddf', line: '#d8dfd2',
  ink: '#19372d', muted: '#52675c', deep: '#11382f', onDark: '#eaf4de',
  lime: '#d4ee8b', green: '#38846b', sage: '#8fb4a1', amber: '#eabd77', warmInk: '#815021',
};

const family = 'Frameforge Bento';
if (typeof document !== 'undefined') {
  for (const [weight, file] of [['400', 'Rg'], ['700', 'Bd']]) {
    void loadFont({family, url: staticFile('fonts/line-seed/kr/LINESeedKR-' + file + '.woff2'), weight})
      .catch(cancelRender);
  }
}

/** 벤토 보고서의 배경, 기본 글자색과 글꼴.
 * @example <StyleCanvas />
 */
export function StyleCanvas({children, background = bento.background, color = bento.ink}: {children?: ReactNode; background?: string; color?: string}) {
  assertCssValue('StyleCanvas background', 'color', background, 'a CSS color string');
  assertCssValue('StyleCanvas color', 'color', color, 'a CSS color string');
  return <div style={{
    position: 'absolute', inset: 0, padding: '76px 106px 44px', background, color,
    fontFamily: '"' + family + '", "Apple SD Gothic Neo", sans-serif', boxSizing: 'border-box', fontVariantNumeric: 'tabular-nums',
  }}>{children}</div>;
}

/** 제목, 부제, 기간을 배치하는 헤더.
 * @example <ReportHeader title="Weekly report" subtitle="Sales" period="Week 12" />
 */
export function ReportHeader({title, subtitle, period}: {title: string; subtitle: string; period: string}) {
  return <header style={{display: 'flex', justifyContent: 'space-between', alignItems: 'end', marginBottom: 27}}>
    <div>
      <h1 style={{fontSize: 78, lineHeight: 1.04, margin: '0 0 14px', letterSpacing: '-.055em'}}>{title}</h1>
      <div style={{fontSize: 38, color: bento.muted}}>{subtitle}</div>
    </div>
    <div style={{
      display: 'flex', alignItems: 'center', gap: 15, fontWeight: 700, fontSize: 38, color: bento.ink,
      background: bento.card, padding: '12px 19px', border: '1px solid ' + bento.line, borderRadius: 12,
    }}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M7 2v6m10 -6v6M3 10h18" />
      </svg>
      <span>{period}</span>
    </div>
  </header>;
}

const tones = {
  plain: {background: bento.card, color: bento.ink, border: bento.line},
  hero: {background: bento.deep, color: bento.onDark, border: bento.deep},
  sage: {background: bento.tinted, color: bento.ink, border: '#d5dfd3'},
};

/** 등장 진행도와 테두리 강조를 받는 카드. colors로 표면·글자·테두리·강조색을 정함.
 * @example <BentoCard title="Revenue">₩28,000</BentoCard>
 */
export function BentoCard({title, tone = 'plain', progress = 1, offset = 0, focus = 0, colors, children, style}: {
  title: string; tone?: keyof typeof tones; progress?: number; offset?: number; focus?: number; children: ReactNode; style?: CSSProperties;
  colors?: {background?: string; color?: string; border?: string; focus?: string};
}) {
  if (!Object.hasOwn(tones, tone)) {
    throw new Error(`BentoCard tone "${tone}" is invalid. Allowed values: ${Object.keys(tones).join(', ')}.`);
  }
  if (colors !== undefined) {
    if (!colors || typeof colors !== 'object' || Array.isArray(colors)) {
      throw new Error('BentoCard colors is invalid. Expected an object with optional background, color, border and focus colors.');
    }
    for (const key of ['background', 'color', 'border', 'focus'] as const) {
      if (colors[key] !== undefined) assertCssValue(`BentoCard colors.${key}`, 'color', colors[key], 'a CSS color string');
    }
  }
  const {background, color, border} = {...tones[tone], ...colors};
  const outline = colors?.focus ? `color-mix(in srgb, ${colors.focus} ${focus * 100}%, transparent)` : `rgb(234 189 119 / ${focus})`;
  return <section style={{
    minWidth: 0, padding: '30px 34px', borderRadius: 25, boxSizing: 'border-box',
    background, color, border: '1px solid ' + border, boxShadow: '0 4px 10px #12342b09',
    outline: `4px solid ${outline}`, outlineOffset: -4,
    ...style, opacity: progress, transform: 'translateY(' + offset + 'px)',
  }}>
    <h2 style={{margin: 0, fontWeight: 700, fontSize: 38, lineHeight: 1.17, letterSpacing: '-.025em'}}>{title}</h2>
    {children}
  </section>;
}

/** enter는 카드 등장 진행도, fill은 차트 채움 진행도, offset은 세로 이동 거리(px).
 * @example bentoCue({frame, fps, delay: 12})
 */
export function bentoCue({frame, fps, delay = 0, intensity = 1}: {frame: number; fps: number; delay?: number; intensity?: number}) {
  const enter = spring({frame, fps, delay, config: springTokens.quick});
  const fill = spring({frame, fps, delay, config: springTokens.gentle});
  return {enter, fill, offset: 29 * (1 - enter) * intensity};
}

/** 실제 수치와 단위를 표시하는 막대 차트. viewWidth·viewHeight는 SVG 좌표 크기, 글자 크기와 막대 아래 범례 간격도 같은 좌표 단위.
 * @example <BentoBars bars={[{label: "Mon", value: 20}]} progress={[1]} max={30} unit="sales" />
 */
export function BentoBars({
  bars, progress, max, unit, dark = true, viewWidth = 900, viewHeight = 342, axisSize = 19, legendSize = 24, valueSize = 25, legendGap = 11,
}: {
  bars: readonly {label: string; value: number; highlight?: boolean}[];
  progress: readonly number[];
  max: number;
  unit: string;
  dark?: boolean;
  viewWidth?: number;
  viewHeight?: number;
  axisSize?: number;
  legendSize?: number;
  valueSize?: number;
  legendGap?: number;
}) {
  assertSize('BentoBars axisSize', axisSize);
  assertSize('BentoBars legendSize', legendSize);
  assertSize('BentoBars valueSize', valueSize);
  assertSize('BentoBars legendGap', legendGap, 'nonnegative');
  const x = 72 + 3 * Math.max(0, axisSize - 19);
  const y = 38 + Math.max(0, valueSize - 25);
  const field = {x, y, height: viewHeight - y - 54 - Math.max(0, legendSize - 24) - (legendGap - 11), width: viewWidth - x - 24};
  const floor = field.y + field.height;
  const step = field.width / bars.length;
  const barWidth = step * .55;
  const labelInk = dark ? '#c2dacf' : bento.muted;
  const highlight = dark ? bento.lime : bento.green;
  return <svg viewBox={`0 0 ${viewWidth} ${viewHeight}`} width="100%" role="img" aria-label={unit + ', ' + bars.map(bar => bar.label + ' ' + bar.value).join(', ')}
    style={{display: 'block', overflow: 'visible'}}>
    <text x="0" y={axisSize - 4} fill={labelInk} fontSize={axisSize}>{unit}</text>
    {[0, 1, 2, 3].map(tick => {
      const y = floor - field.height * tick / 3;
      return <g key={tick}>
        <path d={['M', field.x, y, 'h', field.width].join(' ')} stroke={dark ? '#426458' : bento.line} strokeWidth="1.5" />
        <text x={field.x - 14} y={y + 7} textAnchor="end" fill={labelInk} fontSize={axisSize}>{Math.round(max * tick / 3).toLocaleString('ko-KR')}</text>
      </g>;
    })}
    {bars.map(({label, value, highlight: selected}, i) => {
      const center = field.x + step * (i + .5);
      const height = field.height * (value / max) * (progress[i] ?? 1);
      return <g key={label}>
        <rect x={center - barWidth / 2} y={floor - height} width={barWidth} height={height}
          rx="7" fill={selected ? highlight : dark ? '#548879' : bento.sage} />
        <text x={center} y={floor + legendSize + legendGap} textAnchor="middle" fill={selected ? highlight : labelInk} fontSize={legendSize} fontWeight={selected ? 700 : 400}>{label}</text>
        {selected && <text x={center} y={floor - height - 11} textAnchor="middle" fill={highlight} fontSize={valueSize} fontWeight="700"
          opacity={progress[i] ?? 1} paintOrder="stroke" stroke={dark ? bento.deep : bento.card} strokeWidth="5"
          strokeLinejoin="round">{value.toLocaleString('ko-KR')}</text>}
      </g>;
    })}
  </svg>;
}

/** 항목별 비중을 가로 막대로 표시.
 * @example <BentoShares items={[{name: "Bread", share: 65}]} progress={[1]} />
 */
export function BentoShares({items, progress}: {
  items: readonly {name: string; share: number}[];
  progress: readonly number[];
}) {
  return <div style={{
    display: 'grid', gridTemplateColumns: 'max-content minmax(0, 1fr) minmax(82px, max-content)',
    alignItems: 'center', gap: '29px 18px', fontSize: 38, marginTop: 37,
  }}>
    {items.map(({name, share}, i) => {
      const value = share * (progress[i] ?? 1);
      return <Fragment key={name}>
        <span>{name}</span>
        <span aria-hidden style={{height: 11, borderRadius: 6, background: '#e3eae1'}}>
          <span style={{display: 'block', height: '100%', width: value + '%', borderRadius: 6,
            background: i === 0 ? bento.green : bento.sage}} />
        </span>
        <strong style={{textAlign: 'right'}}>{Math.round(value)}%</strong>
      </Fragment>;
    })}
  </div>;
}

/** 지정 프레임 구간에서 카드 강조 강도 0–1을 반환.
 * @example bentoFocus({frame, from: 30, to: 90})
 */
export function bentoFocus({frame, from, to}: {frame: number; from: number; to: number}) {
  return Math.max(0, Math.min(1, (frame - from) / 10, (to - frame) / 12));
}

type LineProps = {
  values: readonly number[];
  max: number;
  progress: number;
  color?: string;
  label: string;
};

/** 숫자 옆에 두는 작은 추이선.
 * @example <BentoSparkline values={[12, 20, 16]} max={24} progress={1} label="Sales trend" />
 */
export function BentoSparkline({values, max, progress, color = bento.green, label}: LineProps) {
  const points = values.map((value, i) => `${7 + 306 * i / Math.max(1, values.length - 1)},${62 - 52 * value / max}`).join(' ');
  return <svg width="100%" viewBox="0 0 320 71" role="img" aria-label={label} style={{display: 'block'}}>
    <path d="M7 62H313M7 10H313" fill="none" stroke="currentColor" strokeOpacity=".16" />
    <polyline points={points} pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress}
      stroke={color} strokeWidth="4.5" fill="none" strokeLinejoin="round" strokeLinecap="round" />
  </svg>;
}

/** 축과 눈금이 있는 꺾은선 차트. axisSize는 눈금, legendSize는 아래 항목의 글자 크기.
 * @example <BentoLine values={[12, 20, 16]} max={24} progress={1} label="Sales trend" labels={["Mon", "Tue", "Wed"]} />
 */
export function BentoLine({values, max, progress, color = bento.green, label, labels, dark = false, axisSize = 19, legendSize = 22}: LineProps & {
  labels: readonly string[]; dark?: boolean; axisSize?: number; legendSize?: number;
}) {
  assertSize('BentoLine axisSize', axisSize);
  assertSize('BentoLine legendSize', legendSize);
  const left = 60 + 3 * Math.max(0, axisSize - 19);
  const floor = 258 - Math.max(0, legendSize - 22);
  const atX = (i: number, count: number) => left + (748 - left) * i / Math.max(1, count - 1);
  const points = values.map((value, i) => `${atX(i, values.length)},${floor - 200 * value / max}`).join(' ');
  const axis = dark ? '#b6d1c4' : bento.muted;
  return <svg width="100%" viewBox="0 0 780 305" role="img" aria-label={label} style={{display: 'block'}}>
    {[0, 1, 2, 3, 4].map(i => <g key={i}>
      <path d={`M${left} ${floor - i * 50}H748`} stroke={axis} opacity=".31" />
      <text x={left - 13} y={floor + 7 - i * 50} textAnchor="end" fill={axis} fontSize={axisSize}>{Math.round(i * max / 4)}</text>
    </g>)}
    <polyline points={points} pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress}
      stroke={color} strokeWidth="6" fill="none" strokeLinejoin="round" strokeLinecap="round" />
    {labels.map((text, i) => <text key={i} x={atX(i, labels.length)} y={floor + legendSize + 8} fill={axis}
      textAnchor="middle" fontSize={legendSize}>{text}</text>)}
  </svg>;
}

/** 단일 달성률을 표시하는 고리. trackColor는 채워지지 않은 부분의 색.
 * @example <BentoRing value={65} label="65 percent" />
 */
export function BentoRing({value, progress = 1, label, color = bento.green, trackColor = '#dce5d8'}: {
  value: number; progress?: number; label: string; color?: string; trackColor?: string;
}) {
  assertCssValue('BentoRing trackColor', 'color', trackColor, 'a CSS color string');
  return <svg viewBox="0 0 120 120" role="img" aria-label={label} style={{display: 'block', width: '100%', height: '100%'}}>
    <circle cx="60" cy="60" r="49" fill="none" stroke={trackColor} strokeWidth="11" />
    <circle cx="60" cy="60" r="49" fill="none" stroke={color} strokeWidth="11" strokeLinecap="round"
      pathLength="100" strokeDasharray={`${value * progress} 100`} transform="rotate(-90 60 60)" />
  </svg>;
}

const segmentColors = [bento.green, '#bb7d36', '#789b87', '#695b45', '#526970'];

/** 부채꼴과 범례로 구성비를 표시. legendGap은 CSS의 범례 행·열 간격.
 * @example <BentoDonut items={[{name: "Bread", share: 65}, {name: "Rolls", share: 35}]} progress={1} />
 */
export function BentoDonut({items, progress, legendGap = '11px 14px'}: {items: readonly {name: string; share: number}[]; progress: number; legendGap?: string}) {
  assertCssValue('BentoDonut legendGap', 'gap', legendGap, 'a CSS gap string such as "11px 14px"');
  let offset = 0;
  const segments = items.map(({name, share}, i) => {
    const start = offset;
    offset += share;
    return {name, share, start, color: segmentColors[i % segmentColors.length]};
  });
  return <div style={{display: 'grid', gridTemplateColumns: 'minmax(110px, .73fr) 1fr', alignItems: 'center', gap: 30}}>
    <svg viewBox="0 0 160 160" width="100%" style={{display: 'block', maxHeight: 199}} aria-hidden="true">
      <circle cx="80" cy="80" r="61" fill="none" stroke="#e1e8df" strokeWidth="20" />
      {segments.map(({name, share, start, color}) => {
        const visible = Math.max(0, Math.min(share - 1.4, progress * 100 - start));
        return <circle key={name} cx="80" cy="80" r="61" fill="none" stroke={color} strokeWidth="20"
          pathLength="100" strokeDasharray={`${visible} 100`} strokeDashoffset={-start} transform="rotate(-90 80 80)" />;
      })}
    </svg>
    <div style={{display: 'grid', gridTemplateColumns: '11px minmax(0, 1fr) auto', alignItems: 'center', gap: legendGap, fontSize: 38}}>
      {segments.map(({name, share, start, color}) => <Fragment key={name}>
        <span aria-hidden="true" style={{height: 11, borderRadius: 3, background: color}} />
        <span>{name}</span>
        <strong style={{textAlign: 'right', minWidth: 78}}>{progress * 100 >= start + share - .01 ? share + '%' : '—'}</strong>
      </Fragment>)}
    </div>
  </div>;
}

/** 항목과 수치를 순위 목록으로 표시.
 * @example <BentoRank items={[{name: "Bread", value: "65"}]} />
 */
export function BentoRank({items, progress = 1}: {
  items: readonly {name: string; value: string}[]; progress?: number;
}) {
  return <ol style={{listStyle: 'none', padding: 0, margin: '16px 0 0', fontSize: 38}}>
    {items.map(({name, value}, i) => <li key={name} style={{
      display: 'grid', gridTemplateColumns: '40px minmax(0, 1fr) auto', alignItems: 'center', gap: 9,
      whiteSpace: 'nowrap', borderTop: '1px solid ' + bento.line, padding: '10px 0',
      opacity: Math.min(1, Math.max(0, progress * 1.5 - i * .15)),
    }}>
      <span style={{color: i === 0 ? bento.warmInk : bento.muted}}>{String(i + 1).padStart(2, '0')}</span>
      <span>{name}</span><strong>{value}</strong>
    </li>)}
  </ol>;
}
