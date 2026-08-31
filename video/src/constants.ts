export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

export const SCENES = [
  {id: 'intro', compositionId: 'Scene01Intro', durationInFrames: 12 * FPS, audio: 'voiceover/01-intro.wav'},
  {id: 'discovery', compositionId: 'Scene02Discovery', durationInFrames: 16 * FPS, audio: 'voiceover/02-discovery.wav'},
  {id: 'context', compositionId: 'Scene03Context', durationInFrames: 20 * FPS, audio: 'voiceover/03-context.wav'},
  {id: 'proposal', compositionId: 'Scene04Proposal', durationInFrames: 25 * FPS, audio: 'voiceover/04-proposal.wav'},
  {id: 'edit', compositionId: 'Scene05AthleteEdit', durationInFrames: 19 * FPS, audio: 'voiceover/05-edit.wav'},
  {id: 'evaluation', compositionId: 'Scene06Evaluation', durationInFrames: 20 * FPS, audio: 'voiceover/06-evaluation.wav'},
  {id: 'repair', compositionId: 'Scene07Repair', durationInFrames: 25 * FPS, audio: 'voiceover/07-repair.wav'},
  {id: 'validation', compositionId: 'Scene08Validation', durationInFrames: 14 * FPS, audio: 'voiceover/08-validation.wav'},
  {id: 'approval', compositionId: 'Scene09Approval', durationInFrames: 11 * FPS, audio: 'voiceover/09-approval.wav'},
] as const;

export const TOTAL_FRAMES = SCENES.reduce((sum, scene) => sum + scene.durationInFrames, 0);
