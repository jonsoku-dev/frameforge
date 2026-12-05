import {Composition, registerRoot} from 'frameforge';
import {BentoDashboard} from './Spot';

registerRoot(() => <Composition id="BentoDashboard" component={BentoDashboard} durationInFrames={240} fps={30} width={1920} height={1080} />);
