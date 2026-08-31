import {useCurrentFrame} from 'remotion';
import {LiveCaptureFrame} from '../components/LiveCaptureFrame';
import {SceneShell} from '../components/SceneShell';
export const RepairScene: React.FC = () => { const frame = useCurrentFrame(); return <SceneShell number="07" label="CADENCE RECOMMENDATION + REPAIR" audio="voiceover/07-repair.wav"><LiveCaptureFrame src={frame < 390 ? 'captures/07-recommendation.png' : 'captures/07-repaired.png'} badge={frame < 390 ? 'CADENCE RECOMMENDS · TWO BOUNDED OPTIONS' : 'CADENCE REPAIR · R02→R03'}/></SceneShell>; };
