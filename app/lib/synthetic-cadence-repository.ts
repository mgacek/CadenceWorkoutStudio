import type { CadenceRepository, DashboardData, NewActivity, RiderProfile } from './cadence-repository';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const SYNTHETIC_STORAGE_KEY = 'cadence-webmcp-demo-v1';

export const canonicalSyntheticData: DashboardData = {
  context_version: 'synthetic-v1',
  profile: {
    name: 'Maya Chen',
    age: 36,
    ftp: 268,
    goal: 'Build durable climbing power for the fictional North Ridge Gran Fondo',
    weekly_hours: 7,
    experience: 'intermediate',
  },
  readiness: {
    score: 68,
    band: 'moderate',
    updated_at: '2026-08-26T07:00:00-05:00',
    tsb: -4,
    form_status: 'Balanced',
    recovery_status: 'Moderate',
    recommendation: 'Sweet spot progression',
    rationale: 'Synthetic training load and the rider’s fictional check-in indicate moderate readiness. Keep today controlled so Saturday’s long ride stays protected.',
  },
  today_workout: {
    workout_id: 'workout-today-sweet-spot-3x12',
    name: '3 × 12 minutes at sweet spot',
    duration_minutes: 75,
    intensity_band: 'sweet_spot',
    training_cost: 'moderate_high',
  },
  protected_sessions: [{
    session_id: 'protected-saturday-long-ride',
    day: 'Saturday',
    name: 'North Ridge endurance ride',
    duration_minutes: 180,
    protection_reason: 'Priority aerobic session for the fictional event build',
  }],
  workout_decision: null,
  workout_studio: { draft: null, library: [], rideContext: { goal: 'ftp', rideEnvironment: null, recentTraining: 'low', availableMinutes: 60 } },
  activity_log: [],
  activities: [
    { id: 'synthetic-aerobic-ride', sport: 'cycling', title: 'Aerobic endurance', activity_date: '2026-08-25', duration_minutes: 92, training_load: 68, source: 'synthetic', distance_km: 49, avg_power: 181, normalized_power: 194, avg_heart_rate: 136, avg_cadence: 88, elevation_m: 410, calories: 860, notes: 'Smooth, fictional aerobic pacing.' },
    { id: 'synthetic-tempo-ride', sport: 'cycling', title: 'Tempo progression', activity_date: '2026-08-24', duration_minutes: 96, training_load: 92, source: 'synthetic', distance_km: 51, avg_power: 205, normalized_power: 218, avg_heart_rate: 148, avg_cadence: 86, elevation_m: 520, calories: 980, notes: 'Synthetic session completed with even pacing.' },
    { id: 'synthetic-sweet-spot', sport: 'cycling', title: 'Sweet spot 3 × 10', activity_date: '2026-08-22', duration_minutes: 72, training_load: 66, source: 'synthetic', distance_km: 38, avg_power: 220, normalized_power: 232, avg_heart_rate: 154, avg_cadence: 87, elevation_m: 260, calories: 790, notes: 'Fictional intervals completed at the low end of target.' },
    { id: 'synthetic-walk', sport: 'walking', title: 'Evening walk', activity_date: '2026-08-21', duration_minutes: 42, training_load: 8, source: 'synthetic', distance_km: 4, avg_power: null, normalized_power: null, avg_heart_rate: null, avg_cadence: null, elevation_m: null, calories: null, notes: 'Easy synthetic recovery movement.' },
  ],
  analyses: [{
    id: 'synthetic-daily-analysis',
    analysis_type: 'daily',
    title: 'Why sweet spot today?',
    narrative: 'The recent synthetic aerobic ride created useful stress without emptying the tank. Today’s sweet spot work builds sustained power, but its cost should stay bounded ahead of Saturday’s protected long ride.',
    lesson_title: 'The repeatability rule',
    lesson_body: 'Sweet spot is useful when it remains controlled enough to repeat. Finish feeling like one more well-paced interval would have been possible.',
    recommendation: '3 × 12 minutes at 88–92% FTP',
  }],
  memories: [{ id: 'synthetic-pacing-memory', insight: 'Maya executes sweet spot best when the first interval starts at the low end of the target range.', confidence: 74, evidence_count: 3 }],
};

const cloneCanonical = () => structuredClone(canonicalSyntheticData);

function touchContext(data: DashboardData) {
  const revision = Number(data.context_version.match(/-r(\d+)$/)?.[1] ?? 0) + 1;
  data.context_version = `synthetic-v1-r${revision}`;
  return data;
}

function isDashboardData(value: unknown): value is DashboardData {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<DashboardData>;
  return data.context_version?.startsWith(canonicalSyntheticData.context_version) === true
    && typeof data.profile?.name === 'string'
    && typeof data.today_workout?.duration_minutes === 'number'
    && Array.isArray(data.activities)
    && Array.isArray(data.analyses)
    && Array.isArray(data.memories)
    && Array.isArray(data.protected_sessions)
    && (data.workout_decision === null || typeof data.workout_decision?.previewId === 'string')
    && Array.isArray(data.activity_log)
    && data.protected_sessions.length > 0;
}

function normalizeDashboardData(data: DashboardData): DashboardData {
  return {
    ...data,
    workout_studio: data.workout_studio && Array.isArray(data.workout_studio.library)
      ? { ...data.workout_studio, rideContext: {
        goal: data.workout_studio.rideContext?.goal ?? 'ftp',
        rideEnvironment: data.workout_studio.rideContext?.rideEnvironment ?? null,
        recentTraining: data.workout_studio.rideContext?.recentTraining ?? 'low',
        availableMinutes: data.workout_studio.rideContext?.availableMinutes ?? 60,
        confirmedAt: data.workout_studio.rideContext?.confirmedAt,
      } }
      : { draft: null, library: [], rideContext: { goal: 'ftp', rideEnvironment: null, recentTraining: 'low', availableMinutes: 60 } },
  };
}

export function createSyntheticCadenceRepository(storage?: StorageLike): CadenceRepository {
  const read = (): DashboardData => {
    if (!storage) return cloneCanonical();
    try {
      const serialized = storage.getItem(SYNTHETIC_STORAGE_KEY);
      if (!serialized) return cloneCanonical();
      const parsed = JSON.parse(serialized) as DashboardData;
      return isDashboardData(parsed) ? normalizeDashboardData(parsed) : cloneCanonical();
    } catch {
      return cloneCanonical();
    }
  };

  const write = (data: DashboardData) => {
    try {
      storage?.setItem(SYNTHETIC_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // The synthetic dashboard remains usable when browser storage is blocked.
    }
    return structuredClone(data);
  };

  return {
    getDashboard: read,
    updateProfile(profile: RiderProfile) {
      return write(touchContext({ ...read(), profile: structuredClone(profile) }));
    },
    addActivity(activity: NewActivity) {
      const data = read();
      data.activities.unshift({
        ...activity,
        id: crypto.randomUUID(),
        source: 'manual',
        normalized_power: null,
        avg_heart_rate: null,
        avg_cadence: null,
        elevation_m: null,
        calories: null,
      });
      return write(touchContext(data));
    },
    saveFeedback(analysisId, feedback) {
      const data = read();
      data.analyses = data.analyses.map((analysis) => analysis.id === analysisId ? { ...analysis, rider_feedback: feedback } : analysis);
      return write(data);
    },
    saveDashboard(data) {
      return write(structuredClone(data));
    },
    reset() {
      try {
        storage?.removeItem(SYNTHETIC_STORAGE_KEY);
      } catch {
        // Returning the canonical fixture still resets the visible session.
      }
      return cloneCanonical();
    },
  };
}

export function createBrowserCadenceRepository() {
  if (typeof window === 'undefined') return createSyntheticCadenceRepository();
  try {
    return createSyntheticCadenceRepository(window.localStorage);
  } catch {
    return createSyntheticCadenceRepository();
  }
}
