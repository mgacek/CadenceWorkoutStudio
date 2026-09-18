import {AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {TransitionSeries} from '@remotion/transitions';

const chapters = [
  {seconds: 3.5, title: 'One shared\nworkout.', detail: 'Agent intent. Cadence rules.\nAthlete control.', image: '04-proposal.png', label: 'THE WORKOUT STUDIO'},
  {seconds: 4, title: 'Start with\nthe rider.', detail: '60 minutes · Indoor\n286-watt FTP', image: '03-context.png', label: '01 / CONFIRM CONTEXT'},
  {seconds: 4.5, title: 'Intent becomes\nintervals.', detail: 'An over-under draft, with\na 10-minute cooldown.', image: '04-proposal.png', label: '02 / PROPOSE'},
  {seconds: 4.5, title: 'Every edit\nis checked.', detail: 'One extra repetition.\n64 minutes. A visible conflict.', image: '05-edit.png', label: '03 / EDIT & EVALUATE'},
  {seconds: 5, title: 'Repair the\nconstraint.', detail: '59 minutes. Threshold work\nand cooldown preserved.', image: '07-repaired.png', label: '04 / REPAIR'},
  {seconds: 4, title: 'Validate this\nexact revision.', detail: 'Revision 3 is checked.\nThe athlete still decides.', image: '08-validated.png', label: '05 / VALIDATE'},
  {seconds: 4.5, title: 'Your workout.\nYour approval.', detail: 'Approve the reviewed revision.\nThen export it for your ride.', image: '09-approved.png', label: '06 / APPROVE & EXPORT'},
];

const Chapter: React.FC<{index: number}> = ({index}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const chapter = chapters[index];
  return <AbsoluteFill style={{background: '#151913', color: '#f2f0e9', fontFamily: 'Arial, sans-serif'}}>
    <div style={{position: 'absolute', left: 76, top: 64, fontSize: 26, letterSpacing: 5, color: '#d7f04a'}}>C / CADENCE</div>
    <div style={{position: 'absolute', right: 76, top: 69, fontSize: 20, letterSpacing: 3, color: '#acb3a5'}}>WORKOUT STUDIO / 30 SECONDS</div>
    <div style={{position: 'absolute', left: 76, top: 254, width: 550, opacity: interpolate(frame, [0, 12], [0, 1], {extrapolateRight: 'clamp'})}}>
      <div style={{fontSize: 20, color: '#d7f04a', letterSpacing: 3, marginBottom: 30}}>{chapter.label}</div>
      <div style={{fontFamily: 'Georgia, serif', fontSize: 68, lineHeight: 1.08, whiteSpace: 'pre-line', letterSpacing: -2}}>{chapter.title}</div>
      <div style={{marginTop: 36, fontSize: 29, lineHeight: 1.5, color: '#b7bfb0', whiteSpace: 'pre-line'}}>{chapter.detail}</div>
      <div style={{marginTop: 62, height: 3, width: 90, background: '#d7f04a'}} />
    </div>
    <div style={{position: 'absolute', left: 668, right: 64, top: 160, bottom: 100, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <Img src={staticFile(`captures/${chapter.image}`)} style={{maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', border: '1px solid #48513e', boxShadow: '0 24px 60px #0006'}} />
    </div>
    <div style={{position: 'absolute', left: 76, bottom: 51, color: '#959e8d', fontSize: 18}}>Synthetic rider · Recorded product screens</div>
    <div style={{position: 'absolute', right: 76, bottom: 51, color: '#d7f04a', fontSize: 18}}>AGENT SHAPES / CADENCE CHECKS / ATHLETE APPROVES</div>
    <div style={{position: 'absolute', left: 0, bottom: 0, height: 5, background: '#d7f04a', width: `${interpolate(frame, [0, durationInFrames - 1], [0, 100])}%`}} />
  </AbsoluteFill>;
};

export const Walkthrough = () => <TransitionSeries>{chapters.map((chapter, index) => <TransitionSeries.Sequence key={chapter.label} name={chapter.label} durationInFrames={chapter.seconds * 30}><Sequence layout="none"><Chapter index={index}/></Sequence></TransitionSeries.Sequence>)}</TransitionSeries>;
