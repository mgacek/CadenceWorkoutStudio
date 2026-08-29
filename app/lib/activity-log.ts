export type ActivityActor = 'human' | 'site_tool';

export type StudioActivity = {
  id: string;
  actor: ActivityActor;
  action: 'inspected' | 'context_updated' | 'drafted' | 'edited' | 'evaluated' | 'repaired' | 'validated' | 'authorized' | 'saved' | 'exported';
  summary: string;
  outcome: 'success' | 'error';
  timestamp: string;
};

export function studioActivity(
  actor: ActivityActor,
  action: StudioActivity['action'],
  summary: string,
  now = new Date(),
  outcome: StudioActivity['outcome'] = 'success',
): StudioActivity {
  return { id: crypto.randomUUID(), actor, action, summary, outcome, timestamp: now.toISOString() };
}
