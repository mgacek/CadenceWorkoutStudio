import type { Activity } from './cadence-repository';

export type ActivityEvidence = Pick<Activity, 'sport' | 'duration_minutes' | 'training_load'>
  & Partial<Pick<Activity, 'avg_power' | 'normalized_power'>>;

export function analyzeActivity(activity: ActivityEvidence, ftp: number) {
  const hours = activity.duration_minutes / 60;
  const loadDensity = hours > 0 ? Math.round(activity.training_load / hours) : 0;

  if (activity.training_load <= 0) {
    return {
      verdict: 'Supporting work, with no training load recorded.',
      detail: 'This synthetic activity has no training-load value. Cadence counts the time and consistency, but does not add it to cycling load or use it as evidence of a hard session.',
      loadDensity,
    };
  }

  const effort = activity.training_load >= 90
    ? 'This was a demanding session that deserves recovery before the next hard effort.'
    : activity.training_load >= 40
      ? 'This was productive training stress: meaningful enough to build fitness without automatically requiring a recovery day.'
      : 'This was light training stress that should be relatively easy to absorb.';
  const power = activity.sport === 'cycling' && activity.avg_power && ftp > 0
    ? ` Average power was ${Math.round(activity.avg_power / ftp * 100)}% of your ${ftp} W FTP.`
    : '';

  return {
    verdict: activity.training_load >= 90 ? 'A key load-bearing session.' : activity.training_load >= 40 ? 'A productive building session.' : 'Light, absorbable work.',
    detail: `${effort}${power}`,
    loadDensity,
  };
}
