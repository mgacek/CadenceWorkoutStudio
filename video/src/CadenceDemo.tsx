import {TransitionSeries} from '@remotion/transitions';
import {Captions} from './components/Captions';
import {SCENES} from './constants';
import {IntroScene} from './scenes/IntroScene';
import {DiscoveryScene} from './scenes/DiscoveryScene';
import {ContextScene} from './scenes/ContextScene';
import {ProposalScene} from './scenes/ProposalScene';
import {AthleteEditScene} from './scenes/AthleteEditScene';
import {EvaluationScene} from './scenes/EvaluationScene';
import {RepairScene} from './scenes/RepairScene';
import {ValidationScene} from './scenes/ValidationScene';
import {ApprovalScene} from './scenes/ApprovalScene';

const sceneComponents = [IntroScene, DiscoveryScene, ContextScene, ProposalScene, AthleteEditScene, EvaluationScene, RepairScene, ValidationScene, ApprovalScene];

export const CadenceDemo: React.FC = () => (
  <>
    <TransitionSeries>
      {SCENES.map((scene, index) => {
        const Scene = sceneComponents[index];
        return <TransitionSeries.Sequence key={scene.id} durationInFrames={scene.durationInFrames} name={scene.compositionId}><Scene/></TransitionSeries.Sequence>;
      })}
    </TransitionSeries>
    <Captions/>
  </>
);
