import type {CSSProperties, ReactNode} from 'react';
import {useCurrentFrame} from './index';
import {positive} from './math';

export type SpriteImage = {
  src: string;
  width: number;
  height: number;
  /** Coordinates in the cropped image, in the same units as width and height. */
  pivot?: {x: number; y: number};
};

type JointProps = {
  x?: number;
  y?: number;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
  children?: ReactNode;
};

/** Children inherit this joint's transform and are positioned relative to its pivot. */
export function SpriteJoint({x = 0, y = 0, rotation = 0, scaleX = 1, scaleY = 1, children}: JointProps) {
  return <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0,
    transformOrigin: '0 0', transform: `rotate(${rotation}deg) scale(${scaleX}, ${scaleY})`}}>{children}</div>;
}

/** Pose inputs can be computed from useCurrentFrame() or keyed with interpolate(). */
export function Sprite({image, alt = '', style, children, ...joint}: JointProps & {
  image: SpriteImage;
  alt?: string;
  style?: CSSProperties;
}) {
  const {src, width, height, pivot = {x: width / 2, y: height / 2}} = image;
  positive(width, 'Sprite image width');
  positive(height, 'Sprite image height');
  return <SpriteJoint {...joint}>
    <img src={src} alt={alt} draggable={false} style={{...style, position: 'absolute',
      left: -pivot.x, top: -pivot.y, width, height}} />
    {children}
  </SpriteJoint>;
}

export type SpritePose = Omit<SpriteImage, 'pivot'> & {
  /** Pixels from the crop's left edge to the body axis and top edge to the ground. */
  centerX?: number;
  baseline?: number;
  frames?: number;
};

/** Loop a timed set of poses, placing each pose's body axis and ground line at the same joint. */
export function SpritePoses({poses, hold = 3, start = 0, ...joint}: JointProps & {
  poses: readonly [SpritePose, ...SpritePose[]];
  hold?: number;
  start?: number;
  alt?: string;
  style?: CSSProperties;
}) {
  const frame = useCurrentFrame();
  if (poses.length === 0) throw new Error('SpritePoses requires at least one pose.');
  const ends = poses.map(({frames = hold}) => {
    if (!(Number.isSafeInteger(frames) && frames > 0)) throw new Error('Sprite pose holds must be positive integer frames.');
    return frames;
  });
  const duration = ends.reduce((sum, frames) => sum + frames, 0);
  let offset = Math.max(0, frame - start) % duration;
  const pose = poses.find((_, index) => {
    offset -= ends[index];
    return offset < 0;
  })!;
  const {centerX = pose.width / 2, baseline = pose.height} = pose;
  return <Sprite {...joint} image={{...pose, pivot: {x: centerX, y: baseline}}} />;
}
