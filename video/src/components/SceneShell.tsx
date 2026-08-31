import {Audio} from '@remotion/media';
import {AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export const SceneShell: React.FC<{number: string; label: string; audio: string; children: React.ReactNode}> = ({number, label, audio, children}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  return (
    <AbsoluteFill className="video-shell" style={{opacity: interpolate(frame, [0, 8, durationInFrames - 8, durationInFrames - 1], [0, 1, 1, 0.94], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)})}}>
      <Audio src={staticFile(audio)} from={12} volume={0.96}/>
      <div className="film-grain"/>
      <header className="video-header">
        <div className="video-brand"><span>C</span><b>CADENCE</b><small>WEBMCP CHALLENGE</small></div>
        <div className="chapter"><small>{number}</small><span>{label}</span></div>
        <div className="runtime"><i/> SYNTHETIC DEMO</div>
      </header>
      <div className="frame-wrap" style={{translate: interpolate(frame, [0, 18], ['0px 18px', '0px 0px'], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)})}}>{children}</div>
    </AbsoluteFill>
  );
};
