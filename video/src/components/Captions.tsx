import type {Caption} from '@remotion/captions';
import {useCallback, useEffect, useState} from 'react';
import {AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, useDelayRender} from 'remotion';

export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [handle] = useState(() => delayRender('Loading Cadence captions'));
  const [captions, setCaptions] = useState<Caption[] | null>(null);
  const load = useCallback(async () => {
    try {
      const response = await fetch(staticFile('captions.json'));
      setCaptions(await response.json() as Caption[]);
      continueRender(handle);
    } catch (error) { cancelRender(error); }
  }, [cancelRender, continueRender, handle]);
  useEffect(() => { void load(); }, [load]);
  if (!captions) return null;
  const timeMs = frame / 30 * 1000;
  const active = captions.find((caption) => timeMs >= caption.startMs && timeMs < caption.endMs);
  if (!active) return null;
  const local = timeMs - active.startMs;
  const remaining = active.endMs - timeMs;
  return <AbsoluteFill className="caption-layer"><div className="caption-card" style={{opacity: interpolate(Math.min(local, remaining), [0, 180], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)}), translate: interpolate(local, [0, 220], ['0px 8px', '0px 0px'], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{active.text.trim()}</div></AbsoluteFill>;
};
