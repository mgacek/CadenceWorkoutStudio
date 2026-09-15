import { Encoder, Profile, type FileIdMesg, type WorkoutMesg, type WorkoutStepMesg } from '@garmin/fitsdk';
import { assertApprovedDraft, expandWorkoutSteps, type WorkoutStudioDraft } from './workout-studio.ts';

/** FIT workout files use timed power steps; approximate ramps with one-minute steps. */
export function serializeWorkoutFit(draft: WorkoutStudioDraft, ftpWatts: number): Uint8Array<ArrayBuffer> {
  assertApprovedDraft(draft);
  const steps = expandWorkoutSteps(draft.blocks).flatMap((block) => {
    const seconds = Math.round(block.durationMinutes * 60);
    const count = block.endFtpPercent === undefined ? 1 : Math.ceil(seconds / 60);
    return Array.from({ length: count }, (_, index) => {
      const start = index * 60;
      const duration = count === 1 ? seconds : Math.min(60, seconds - start);
      const fraction = (start + duration / 2) / seconds;
      const percent = block.targetFtpPercent + ((block.endFtpPercent ?? block.targetFtpPercent) - block.targetFtpPercent) * fraction;
      return { block, duration, watts: Math.round(ftpWatts * percent / 100) };
    });
  });
  const encoder = new Encoder();
  encoder.onMesg(Profile.MesgNum.FILE_ID, {
    type: 'workout', manufacturer: 'development', product: 1,
    timeCreated: new Date(draft.approvedAt!),
  } as FileIdMesg);
  encoder.onMesg(Profile.MesgNum.WORKOUT, {
    sport: 'cycling', wktName: draft.name, numValidSteps: steps.length,
  } as WorkoutMesg);
  steps.forEach(({ block, duration, watts }, index) => {
    encoder.onMesg(Profile.MesgNum.WORKOUT_STEP, {
      messageIndex: index, wktStepName: block.label,
      durationType: 'time', durationValue: duration * 1000,
      targetType: 'power', targetValue: 0,
      // FIT workout_power values above 1000 represent watts + 1000.
      customTargetValueLow: watts + 1000, customTargetValueHigh: watts + 1000,
      intensity: block.type === 'work' ? 'active' : block.type,
    } as WorkoutStepMesg);
  });
  return new Uint8Array(encoder.close());
}
