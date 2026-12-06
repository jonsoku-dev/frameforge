import {AbsoluteFill, Audio, Composition, registerRoot, useCurrentFrame} from 'frameforge';
import {GlyphRise} from '@/blocks';
import {Translucent} from './Spot';

function Clipping({mode = 'moving'}: {mode?: string}) {
  const frame = useCurrentFrame();
  const x = mode === 'moving' ? Math.min(12, 8 * frame - 28)
    : mode.endsWith('last') && frame < 11 ? 12 : -28;
  return <AbsoluteFill style={{background: '#222'}}>
    <div style={{position: 'absolute', left: 48 + 8 * frame, top: 115, width: 220, height: 100, background: '#176c63'}} />
    <div style={{position: 'absolute', inset: 48, overflow: 'hidden'}}>
      <div data-clip={mode.startsWith('unmarked') ? undefined : 'allow'} style={{position: 'absolute', left: mode === 'unmarked' ? x : 0, top: 28, transform: mode === 'unmarked' ? undefined : `translateX(${x}px)`, whiteSpace: 'nowrap', color: 'white', font: '32px sans-serif'}}>
        CLIPPED TEXT
      </div>
    </div>
  </AbsoluteFill>;
}

function WithAudio({src}: {src: string}) {
  return <AbsoluteFill style={{background: '#254'}}><Audio src={src} /></AbsoluteFill>;
}

function BlockClip() {
  const frame = useCurrentFrame();
  const palette = {ink: '#eee', paper: '#222', accent: '#fa0', soft: '#aaa'};
  const fonts = {display: 'sans-serif', ui: 'sans-serif'};
  return <AbsoluteFill style={{background: palette.paper}}>
    <style>{'.tight-mask [data-block="GlyphRise"] span[style*="overflow"] { max-height: .5em }'}</style>
    <div className="tight-mask">
      <GlyphRise {...{frame, palette, fonts}} at={0} x={60} y={40} size={64} text="TIGHT" />
    </div>
    <GlyphRise {...{frame, palette, fonts}} at={0} x={60} y={140} size={64} rise={14} text="FIT" />
  </AbsoluteFill>;
}

registerRoot(() => <>
  <Composition id="WithAudio" component={WithAudio} defaultProps={{src: '/tone.wav'}} durationInFrames={30} fps={30} width={128} height={128} />
  <Composition id="Translucent" component={Translucent} durationInFrames={60} fps={30} width={640} height={360} />
  <Composition id="Clipping" component={Clipping} durationInFrames={12} fps={30} width={400} height={240} />
  <Composition id="BlockClip" component={BlockClip} durationInFrames={12} fps={30} width={400} height={240} />
</>);
