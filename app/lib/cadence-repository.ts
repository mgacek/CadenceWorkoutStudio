export type RiderProfile = {
  name: string;
  age: number;
  ftp: number;
  goal: string;
  weekly_hours: number;
  experience: string;
};

export type Activity = {
  id: string;
  sport: string;
  title: string;
  activity_date: string;
  duration_minutes: number;
  training_load: number;
  source: 'synthetic' | 'manual';
  distance_km: number | null;
  avg_power: number | null;
  normalized_power: number | null;
  avg_heart_rate: number | null;
  avg_cadence: number | null;
  elevation_m: number | null;
  calories: number | null;
  notes: string | null;
};

export type CoachingAnalysis = {
  id: string;
  analysis_type: string;
  title: string;
  narrative: string;
  lesson_title: string;
  lesson_body: string;
  recommendation: string;
  rider_feedback?: 'yes' | 'not-yet';
};

export type Readiness = {
  score: number;
  band: 'moderate';
  updated_at: string;
  tsb: number;
  form_status: string;
  recovery_status: string;
  recommendation: string;
  rationale: string;
};

export type WorkoutSummary = {
  workout_id: string;
  name: string;
  duration_minutes: number;
  intensity_band: 'recovery' | 'endurance' | 'tempo' | 'sweet_spot';
  training_cost: 'low' | 'moderate' | 'moderate_high';
  intervals?: string;
  target_power_watts?: { minimum: number; maximum: number };
};

export type ProtectedSession = {
  session_id: string;
  day: 'Saturday';
  name: string;
  duration_minutes: number;
  protection_reason: string;
};

export type DashboardData = {
  context_version: string;
  profile: RiderProfile;
  activities: Activity[];
  readiness: Readiness;
  analyses: CoachingAnalysis[];
  memories: { id: string; insight: string; confidence: number; evidence_count: number }[];
  today_workout: WorkoutSummary;
  protected_sessions: ProtectedSession[];
  workout_decision: import('./workout-decision').WorkoutDecision | null;
  workout_studio: import('./workout-studio').WorkoutStudioState;
  activity_log: import('./workout-decision').DecisionActivity[];
};

export type NewActivity = Omit<Activity, 'id' | 'source' | 'normalized_power' | 'avg_heart_rate' | 'avg_cadence' | 'elevation_m' | 'calories'>;

export interface CadenceRepository {
  getDashboard(): DashboardData;
  updateProfile(profile: RiderProfile): DashboardData;
  addActivity(activity: NewActivity): DashboardData;
  saveFeedback(analysisId: string, feedback: 'yes' | 'not-yet'): DashboardData;
  saveDashboard(data: DashboardData): DashboardData;
  reset(): DashboardData;
}
