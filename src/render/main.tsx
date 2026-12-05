import {flushSync} from 'react-dom';
import {setInputProps, setStaticFiles, collectAudio, collectFrameHints, collectMotion, type AudioClip, type ClipRect, type StaticFile, type MotionSample} from '../core/index';
import {collectArtifacts, collectVideos, type ArtifactEntry, type VideoClip} from '../core/index';
import {clippedTextMessage, findClippedText, type ClippedText} from './textGuard';
import {findLayoutFaults, type LayoutFault} from './audit';
import {activeInput, Boundary, definitions, discover, info, root, Scene, settle, target, type Info, type Props} from './runtime';
import './style.css';

declare global {
  interface Window {
    __FRAMEFORGE_INPUT__?: Props;
    __FRAMEFORGE_ERROR__?: string;
    __FRAMEFORGE__?: {
      compositions: Info[];
      configure: (props: Props) => Promise<Info[]>;
      /** skip: the frame rendered Experimental.Null; clip: the Experimental.Clipper rectangle to capture. */
      renderFrame: (id: string, frame: number, props?: Props) => Promise<{skip: boolean; clip: ClipRect | null}>;
      /** Allowed text clips and layout findings of the last rendered frame. */
      audit: () => (Omit<ClippedText, 'element' | 'allowed'> & {code: 'allowed_text_clipped'} | LayoutFault)[];
      audio: () => AudioClip[];
      /** The <Video> elements rendered since the last call; read-only, the frame server extracts on demand. */
      video: () => VideoClip[];
      /** The <Artifact> files rendered since the last call, for scripts/artifacts.mjs. */
      artifacts: () => ArtifactEntry[];
      /** Every motion sample reported so far (reset when frame 0 renders); seam-check reads the dump the renderer writes from it. */
      motion: () => MotionSample[];
    };
  }
}

async function start() {
  try {
    setInputProps(window.__FRAMEFORGE_INPUT__ ?? {});
    // getStaticFiles() is synchronous, so the listing loads before any composition renders; without it the list stays empty.
    setStaticFiles(await fetch('/__frameforge/static-files').then(response => response.json() as Promise<StaticFile[]>).catch(() => []));
    await import('@video-entry');
    await discover(window.__FRAMEFORGE_INPUT__ ?? {});
    document.body.classList.add('render-mode');
    const motion: MotionSample[] = [];
    let shown: {width: number; height: number} | null = null;
    let allowedClips: (Omit<ClippedText, 'element' | 'allowed'> & {code: 'allowed_text_clipped'})[] = [];
    window.__FRAMEFORGE__ = {
      compositions: [...definitions.values()].map(info),
      configure: async input => {
        const result = await discover(input);
        window.__FRAMEFORGE__!.compositions = result;
        return result;
      },
      renderFrame: async (id, frame, input = activeInput) => {
        if (JSON.stringify(input) !== JSON.stringify(activeInput)) await window.__FRAMEFORGE__!.configure(input);
        const composition = definitions.get(id);
        if (!composition) throw new Error(`Unknown composition ${id}`);
        if (!Number.isInteger(frame) || frame < 0 || frame >= composition.durationInFrames) throw new Error(`Frame out of range: ${frame}`);
        setInputProps(input);
        if (frame === 0) motion.length = 0;
        shown = composition;
        allowedClips = [];
        window.__FRAMEFORGE_ERROR__ = undefined;
        collectAudio();
        collectFrameHints();
        collectMotion();
        flushSync(() => root.render(<Boundary key={id} resetKey={`${frame}:${composition.durationInFrames}:${JSON.stringify(input)}`}><Scene composition={composition} frame={frame} /></Boundary>));
        await settle();
        const clipped = findClippedText(target);
        const unmarked = clipped.filter(item => !item.allowed);
        if (unmarked.length) throw new Error(clippedTextMessage(unmarked));
        allowedClips = clipped.map(({element, allowed, ...item}) => ({...item, code: 'allowed_text_clipped'}));
        motion.push(...collectMotion());
        return collectFrameHints();
      },
      motion: () => motion,
      audit: () => [...allowedClips, ...(shown ? findLayoutFaults(target, shown) : [])],
      audio: collectAudio,
      video: collectVideos,
      artifacts: collectArtifacts,
    };
  } catch (error) {
    window.__FRAMEFORGE_ERROR__ = String(error);
    root.render(<div className="error" role="alert">{String(error)}</div>);
  }
}

void start();
