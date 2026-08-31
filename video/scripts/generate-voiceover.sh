#!/bin/zsh
set -euo pipefail

video_root="$(cd "$(dirname "$0")/.." && pwd)"
output_dir="$video_root/public/voiceover"
scratch_dir="$(mktemp -d)"
trap 'rm -rf "$scratch_dir"' EXIT
mkdir -p "$output_dir"

voice="Samantha"
rate="165"

names=(
  "01-intro"
  "02-discovery"
  "03-context"
  "04-proposal"
  "05-edit"
  "06-evaluation"
  "07-repair"
  "08-validation"
  "09-approval"
)

lines=(
  "Cadence is a shared workout canvas. An agent can help shape the session, Cadence owns the training boundaries, and the athlete alone approves the exact workout that leaves the studio."
  "Through Web M C P, the browser discovers seven narrow page tools, with no D O M guessing. They share Cadence's application services, and none can approve or export."
  "The agent first inspects the bounded planning context. Cadence already knows the F T P goal, sixty available minutes, and low recent training. It asks for the two missing facts. I confirm two hundred eighty-six watts and an indoor ride, and that same context is visibly locked into Studio."
  "Now the agent supplies intent: threshold variability around ninety-five percent F T P, load below seventy-five, a ten-minute cooldown, and Saturday protected. Cadence selects an approved over-under template, fits the exact blocks, explains the choice, and shows the rejected alternatives."
  "I can still edit the shared artifact directly. I deliberately add a fifth Under repetition. That creates revision two and pushes the workout to sixty-four minutes, so Cadence immediately blocks approval."
  "The agent evaluates revision two, not an earlier copy. It identifies the changed block and the time violation, then asks Cadence for bounded recommendations before sacrificing threshold work."
  "Cadence does not just reject the edit. It recommends the smallest repair: recover time from easy recovery while preserving threshold work, the cooldown, and Saturday. The agent requests that outcome, but Cadence chooses and applies the concrete block change as revision three."
  "Cadence validates that exact revision against F T P, environment, readiness, time, load, cooldown, and the protected ride. The fingerprint now says revision three: checked, but still awaiting me."
  "I approve the reviewed fingerprint and export the indoor workout. The agent collaborated, Cadence enforced the boundaries, and the athlete made the final decision."
)

for index in {1..9}; do
  name="${names[$index]}"
  aiff="$scratch_dir/$name.aiff"
  say -v "$voice" -r "$rate" -o "$aiff" "${lines[$index]}"
  afconvert -f WAVE -d LEI16 "$aiff" "$output_dir/$name.wav"
done

echo "Generated nine voiceover clips in $output_dir"
