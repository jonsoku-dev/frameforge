import {createContext, useContext, useId, type ReactNode} from 'react';
import {rng, spring, springTokens} from 'frameforge';

export const neon = {black: '#04060b', ink: '#071221', cyan: '#66dffb', ice: '#cff9ff', violet: '#9b83e1', amber: '#ffb877'};
const Halo = createContext('');

export function StyleCanvas({children}: {children?: ReactNode}) {
  const id = useId();
  const halo = id + '-halo';
  const field = id + '-field';
  return <Halo.Provider value={halo}>
    <svg viewBox="0 0 1440 810" width="100%" height="100%" style={{display: 'block'}}>
      <defs>
        <radialGradient id={field} cx=".56" cy=".48" r=".58">
          <stop stopColor="#091523" />
          <stop offset="1" stopColor={neon.black} />
        </radialGradient>
        <filter id={halo} x="-35%" y="-75%" width="170%" height="250%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <rect width="1440" height="810" fill={'url(#' + field + ')'} />
      {children}
    </svg>
  </Halo.Provider>;
}

const skyRandom = rng('glow-sky');
const stars = Array.from({length: 116}, () => ({
  x: skyRandom() * 1440, y: 24 + skyRandom() * 571, r: .35 + skyRandom() * 1.3, energy: .14 + skyRandom() * .39,
}));

export function StarField({shift = 0, opacity = 1}: {shift?: number; opacity?: number}) {
  return <g transform={'translate(' + shift + ' 0)'} opacity={opacity}>
    {stars.map(({x, y, r, energy}, i) => <circle key={i} cx={x} cy={y} r={r} fill={i % 7 === 0 ? neon.amber : neon.ice} opacity={energy} />)}
  </g>;
}

export function NeonStroke({d, color = neon.cyan, width = 2, draw = 1, opacity = 1}: {
  d: string; color?: string; width?: number; draw?: number; opacity?: number;
}) {
  const halo = useContext(Halo);
  if (draw <= 0) return null;
  return <g fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round" opacity={opacity}>
    <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} strokeWidth={width * 2.2}
      filter={halo ? 'url(#' + halo + ')' : undefined} opacity=".52" />
    <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} strokeWidth={width} />
  </g>;
}

export function NeonPulse({d, phase, color = neon.ice, width = 3.5, length = .16, opacity = 1}: {
  d: string; phase: number; color?: string; width?: number; length?: number; opacity?: number;
}) {
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round"
    pathLength={1} strokeDasharray={[length, 1 - length].join(' ')} strokeDashoffset={-phase} opacity={opacity} />;
}

export function NeonDot({x, y, radius = 2, color = neon.ice, opacity = 1}: {
  x: number; y: number; radius?: number; color?: string; opacity?: number;
}) {
  return <g fill={color} opacity={opacity}>
    <circle cx={x} cy={y} r={radius * 2.2} opacity=".15" />
    <circle cx={x} cy={y} r={radius} />
  </g>;
}

export function neonDraw({frame, fps, delay = 0, intensity = 1}: {frame: number; fps: number; delay?: number; intensity?: number}) {
  const drawn = spring({frame, fps, delay, config: springTokens.gentle});
  return Math.max(0, 1 - (1 - drawn) * intensity);
}
