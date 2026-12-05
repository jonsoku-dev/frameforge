import {Composition, registerRoot} from 'frameforge';
import {GlowSketch} from './Spot';

registerRoot(() => <Composition id="GlowSketch" component={GlowSketch} durationInFrames={240} fps={30} width={1920} height={1080} />);
