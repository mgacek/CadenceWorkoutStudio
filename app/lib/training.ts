import type { Activity } from './cadence-repository';

export type LoadActivity = Pick<Activity, 'activity_date'> & { training_load: number | null };

const dateKey = (date: Date) => date.toISOString().slice(0, 10);

function dayFromReference(reference: Date | string) {
  if (typeof reference === 'string') return new Date(`${reference}T12:00:00Z`);
  return new Date(Date.UTC(reference.getFullYear(), reference.getMonth(), reference.getDate(), 12));
}

export function summarizeWeek(activities: LoadActivity[], reference: Date | string = new Date()) {
  const current = dayFromReference(reference);
  const mondayOffset = (current.getUTCDay() + 6) % 7;
  const monday = new Date(current);
  monday.setUTCDate(current.getUTCDate() - mondayOffset);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const startDate = dateKey(monday);
  const endDate = dateKey(sunday);
  const dailyLoads = Array<number>(7).fill(0);
  let activityCount = 0;

  for (const activity of activities) {
    if (activity.activity_date < startDate || activity.activity_date > endDate) continue;
    const activityDate = new Date(`${activity.activity_date}T12:00:00Z`);
    const index = Math.round((activityDate.getTime() - monday.getTime()) / 86_400_000);
    if (index < 0 || index > 6) continue;
    dailyLoads[index] += Number(activity.training_load) || 0;
    activityCount += 1;
  }

  return {
    startDate,
    endDate,
    dailyLoads,
    activityCount,
    totalLoad: dailyLoads.reduce((sum, load) => sum + load, 0),
  };
}
