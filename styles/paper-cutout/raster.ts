import type {CSSProperties} from 'react';

/** Follow the image alpha so transparent gutters never cast rectangular shadows. */
export function paperRaster({depth = 3, edge = '#78564a', shadow = '#1e101678'} = {}): CSSProperties {
  return {filter: `drop-shadow(0 ${depth}px 0 ${edge}) drop-shadow(0 ${depth * 2}px ${depth * 2}px ${shadow})`};
}
