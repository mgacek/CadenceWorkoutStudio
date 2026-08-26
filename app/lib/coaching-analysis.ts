import { summarizeWeek } from './training.ts';
import type { Activity, RiderProfile as CadenceRiderProfile } from './cadence-repository';

export type CoachingActivity = Pick<Activity, 'id' | 'sport' | 'title' | 'activity_date' | 'duration_minutes' | 'training_load'>;

export type RiderProfile = Partial<Pick<CadenceRiderProfile, 'ftp' | 'goal'>>;

const weekday = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });

export function buildCurrentCoachingAnalysis(activities: CoachingActivity[], profile: RiderProfile, reference = new Date().toISOString().slice(0, 10)) {
  const week = summarizeWeek(activities, reference);
  const current = activities
    .filter((activity) => activity.activity_date >= week.startDate && activity.activity_date <= week.endDate)
    .sort((a, b) => b.activity_date.localeCompare(a.activity_date));
  const loadActivities = current.filter((activity) => activity.training_load > 0);
  const latest = loadActivities[0];
  const previous = loadActivities[1];
  const goal = profile.goal ? ` This restraint supports your goal to ${profile.goal.charAt(0).toLowerCase()}${profile.goal.slice(1)}.` : '';

  if (!latest) {
    return {
      id: `analysis-daily-${reference}`,
      periodStart: week.startDate,
      periodEnd: reference,
      title: 'Start the week with useful, repeatable work.',
      narrative: 'There is no training load recorded yet this week. Begin with an aerobic ride that lets you finish fresher than you started, then use the response from your legs and breathing to decide when intensity belongs.',
      lessonTitle: 'Consistency beats urgency',
      lessonBody: 'The first session does not need to prove fitness. It should create a signal your body can absorb while preserving room for the next productive day.',
      recommendation: 'Aerobic endurance: 45–75 minutes at 60–70% FTP',
      evidence: { weekLoad: 0, activityIds: [] },
    };
  }

  const latestSummary = `${weekday(latest.activity_date)}’s ${latest.duration_minutes}-minute ${latest.sport} session carried a training load of ${latest.training_load}`;
  const priorSummary = previous ? `, following ${weekday(previous.activity_date)}’s ${previous.duration_minutes}-minute session at ${previous.training_load}` : '';
  const demanding = latest.training_load >= 90 || week.totalLoad >= 0.6 * 350;

  return {
    id: `analysis-daily-${reference}`,
    periodStart: week.startDate,
    periodEnd: reference,
    title: demanding ? 'Absorb the work before adding more.' : 'Build the week one repeatable step at a time.',
    narrative: `${latestSummary}${priorSummary}. That puts this week at ${week.totalLoad} load so far. ${demanding ? 'The quality work is already in the bank; today’s improvement comes from absorbing it. Keep pressure low enough that your breathing stays conversational, or rest if your legs still feel heavy.' : 'There is room to add controlled work, but keep the effort repeatable and let form—not ambition—set the ceiling.'}${goal}`,
    lessonTitle: demanding ? 'Fitness grows between hard sessions' : 'Productive training is repeatable',
    lessonBody: demanding ? 'A demanding ride creates the training signal; recovery is when your body converts that signal into adaptation. Easy days protect the quality of the next hard session.' : 'The best session is one that advances fitness without borrowing too much from tomorrow. Smooth power and stable form are better guides than chasing a single number.',
    recommendation: demanding ? 'Recovery spin: 35–50 minutes below 60% FTP, or rest' : 'Aerobic endurance: 60–75 minutes at 65–75% FTP',
    evidence: { weekLoad: week.totalLoad, activityIds: current.map((activity) => activity.id), latestLoad: latest.training_load, latestDuration: latest.duration_minutes },
  };
}
