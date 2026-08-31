import {Composition, Folder} from 'remotion';
import {CadenceDemo} from './CadenceDemo';
import {FPS, HEIGHT, SCENES, TOTAL_FRAMES, WIDTH} from './constants';
import {IntroScene} from './scenes/IntroScene';
import {DiscoveryScene} from './scenes/DiscoveryScene';
import {ContextScene} from './scenes/ContextScene';
import {ProposalScene} from './scenes/ProposalScene';
import {AthleteEditScene} from './scenes/AthleteEditScene';
import {EvaluationScene} from './scenes/EvaluationScene';
import {RepairScene} from './scenes/RepairScene';
import {ValidationScene} from './scenes/ValidationScene';
import {ApprovalScene} from './scenes/ApprovalScene';

const components = [IntroScene, DiscoveryScene, ContextScene, ProposalScene, AthleteEditScene, EvaluationScene, RepairScene, ValidationScene, ApprovalScene];

export const MyComposition = () => (
  <>
    <Folder name="Cadence-scenes">
      {SCENES.map((scene, index) => {
        const Scene = components[index];
        return <Composition key={scene.id} id={scene.compositionId} component={Scene} durationInFrames={scene.durationInFrames} fps={FPS} width={WIDTH} height={HEIGHT}/>;
      })}
    </Folder>
    <Composition id="CadenceWebMCPDemo" component={CadenceDemo} durationInFrames={TOTAL_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT}/>
  </>
);
