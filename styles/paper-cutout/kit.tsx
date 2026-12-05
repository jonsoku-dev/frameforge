import {useId, type ReactNode} from 'react';
import {rng, spring, springTokens} from 'frameforge';

export const paper = {
  sky: '#a95377', horizon: '#ffbd88', sun: '#ffe2a5',
  cloud: '#ffd3a3', rose: '#dc8f91', lilac: '#a67498',
  plum: '#653d70', ink: '#222344', ocean: '#14476e',
  blue: '#286790', teal: '#549aa9', ivory: '#fff1c3',
};

const randomFiber = rng('paper-fibers');
const fibers = Array.from({length: 205}, () => {
  const x = randomFiber() * 168;
  const y = randomFiber() * 168;
  return {x, y, reach: 0.8 + randomFiber() * 2.4, slant: randomFiber() - 0.45, dark: randomFiber() > 0.45};
});

export function StyleCanvas({children, sun = [343, 351]}: {children?: ReactNode; sun?: readonly [number, number]}) {
  const id = useId();
  const sky = id + '-sky';
  const grain = id + '-grain';
  return <svg viewBox="0 0 1440 810" width="100%" height="100%" style={{display: 'block'}}>
    <defs>
      <linearGradient id={sky} x2="0%" y2="100%">
        <stop stopColor={paper.sky} />
        <stop offset=".58" stopColor="#ed8b82" />
        <stop offset="1" stopColor={paper.horizon} />
      </linearGradient>
      <pattern id={grain} width="168" height="168" patternUnits="userSpaceOnUse">
        {fibers.map(({x, y, reach, slant, dark}, i) => <path key={i} d={['M', x, y, 'l', reach, reach * slant].join(' ')}
          stroke={dark ? '#312447' : '#fff2d5'} strokeWidth={0.63} opacity={dark ? 0.14 : 0.23} />)}
      </pattern>
    </defs>
    <path d="M0 0H1440V810H0Z" fill={'url(#' + sky + ')'} />
    <circle cx={sun[0]} cy={sun[1]} r="158" fill={paper.sun} opacity=".13" />
    <circle cx={sun[0]} cy={sun[1]} r="132" fill={paper.sun} opacity=".22" />
    <circle cx={sun[0]} cy={sun[1]} r="112" fill={paper.sun} />
    {children}
    <path d="M0 0H1440V810H0Z" fill={'url(#' + grain + ')'} pointerEvents="none" />
  </svg>;
}

export function PaperPiece({d, fill, edge = paper.ivory, depth = 5}: {d: string; fill: string; edge?: string; depth?: number}) {
  return <>
    <path d={d} fill={paper.ink} opacity=".19" transform={'translate(' + depth + ' ' + depth * 1.65 + ')'} />
    <path d={d} fill={edge} transform={'translate(0 ' + depth + ')'} />
    <path d={d} fill={fill} />
  </>;
}

export function CloudBank({x, y, scale = 1}: {x: number; y: number; scale?: number}) {
  return <g transform={['translate(', x, ' ', y, ') scale(', scale, ')'].join('')}>
    <PaperPiece d="M-22 126Q-5 74 61 80Q87 26 133 35Q173 37 186 68Q224 45 253 77Q286 74 309 114Q328 152 298 158Q263 169 221 160Q177 184 132 172Q95 178 73 165Q0 181 -22 151Z" fill={paper.rose} edge="#985d85" />
    <PaperPiece d="M-27 145Q8 110 61 122Q80 68 127 71Q163 72 178 103Q203 87 225 101Q261 92 280 128Q303 130 330 153Q344 178 299 185Q244 189 228 177Q184 202 142 187Q98 197 72 185Q-1 197 -27 171Z" fill={paper.cloud} edge="#ec9e93" />
    <path d="M30 129Q72 134 89 105Q105 81 139 85Q121 93 112 109Q91 147 30 134Z" fill={paper.ivory} opacity=".74" />
  </g>;
}

export function PaperWake({x, y, fill, scale = 1}: {x: number; y: number; fill: string; scale?: number}) {
  return <g transform={['translate(', x, ' ', y, ') scale(', scale, ')'].join(' ')} fill={fill}>
    <path d="M0 4Q63 -11 141 8Q67 1 0 10Z" opacity=".82" />
    <path d="M64 27Q123 9 187 17Q117 15 64 30Z" opacity=".62" />
  </g>;
}

export function paperDrift({frame, fps, duration, intensity}: {frame: number; fps: number; duration: number; intensity: number}) {
  const time = frame / fps;
  return {
    rise: spring({frame, fps, config: springTokens.slow}),
    travel: Math.max(0, Math.min(1, time / duration)),
    bob: Math.sin(time * 1.43) * intensity,
  };
}
