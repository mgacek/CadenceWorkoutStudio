import {CanvasImage, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export const LiveCaptureFrame: React.FC<{
  src: string;
  focus?: 'full' | 'left';
  badge?: string;
}> = ({src, focus = 'full', badge}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  return (
    <div className="live-capture-frame">
      <CanvasImage
        src={staticFile(src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: focus === 'left' ? 'left center' : 'center',
          scale: interpolate(frame, [0, durationInFrames - 1], focus === 'left' ? [1.12, 1.16] : [1, 1.025], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: 'perceptual-scale',
          }),
          transformOrigin: focus === 'left' ? 'left center' : 'center',
        }}
      />
      {focus === 'left' && <div className="capture-focus-shade"/>}
      {badge && <div className="capture-badge"><i/>{badge}</div>}
    </div>
  );
};
