import {Composition, registerRoot} from 'frameforge';
import {PaperCutout} from './Spot';

registerRoot(() => <Composition id="PaperCutout" component={PaperCutout} durationInFrames={240} fps={30} width={1920} height={1080} />);
