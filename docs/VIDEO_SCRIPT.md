# Required video script

Target runtime: **2:42**. Keep the screen recording continuous where practical, but trim tool latency and cursor travel. Use the public root `/`; it opens directly into Split Studio with the score, Cadence Check, revision fingerprint, and decision gate visible while the workout changes.

## Before recording

- Open the public deployment in ChatGPT's in-app browser and reset the synthetic demo.
- Set browser zoom so the tool panel, score, Cadence Check, and decision gate are readable.
- Frame the recording so ChatGPT's native site-tool call activity and the resulting Studio changes can be seen together. The on-page tool inspector supports the explanation, but the native call activity proves browser discovery.
- Have the demonstration prompt composed in ChatGPT and ready to send; show it briefly, but do not spend runtime typing or pasting it.
- Keep the Downloads folder visible after the recording so the final `.zwo` download can be verified without fumbling.
- Do one dry run. The intended revision sequence is proposal **R01** → athlete edit **R02** → Cadence repair and validation **R03**.

## 2:42 run of show

| Time | On screen | Narration |
| --- | --- | --- |
| **0:00–0:12** | Start on the empty Workout Studio. Hold briefly on **RIDER CONTEXT**, **CADENCE RECOMMENDATION**, the empty **LIVE WORKOUT** canvas, and the disabled decision buttons. | “Cadence gives self-coached cyclists and agents a shared workout canvas: the agent shapes, Cadence constrains, and only the athlete approves.” |
| **0:12–0:28** | Open **WEBMCP · 7 TOOLS**. Show the seven browser-discovered page tools and scroll just enough to reveal inspection, proposal, evaluation, repair, and validation. Point to **HUMAN DECISION GATE**, then close the inspector with ChatGPT's in-app browser context still recognizable. | “Cadence registers seven structured page tools through WebMCP, so ChatGPT can call domain actions instead of guessing at the DOM. Approval and export are deliberately absent.” |
| **0:28–0:48** | Show the prepared demo prompt in ChatGPT for one to two seconds, then send it. Keep the native `inspect_workout_studio` call activity visible as it runs. Let the agent use the supplied 286-watt FTP and indoor environment in `set_workout_context`; show its native call activity and the matching **RIDER CONTEXT** controls. | “The agent first inspects Cadence’s bounded planning context. My prompt supplies the two current facts it needs, so it can confirm the complete context through a structured tool call and reflect it in Studio.” |
| **0:48–1:13** | Let the agent call `propose_workout_from_intent`. Hold on **CADENCE SELECTED · OVER UNDER**, the rendered blocks, **60 MIN**, **53 TSS**, **24 MIN** threshold time, and the 10-minute cooldown. | “Now the agent supplies intent: threshold variability around ninety-five percent FTP, load below seventy-five, and a ten-minute cooldown. Cadence selects an approved over-under structure and renders the exact workout for review.” |
| **1:13–1:32** | In the human interval editor, change **Under** repetitions from **4** to **5**. Hold on the **4→5 reps** diff marker, **DRAFT · NEEDS REVISION**, **64 MIN**, the red duration meter, the Cadence Check error, and **CHOOSE A REPAIR**. | “I can still edit the shared artifact directly. I deliberately add a fifth Under repetition. That creates revision two and pushes the workout to sixty-four minutes, so Cadence immediately blocks validation and offers bounded repair paths.” |
| **1:32–1:52** | Ask ChatGPT: **Evaluate my exact current revision.** Let it call `evaluate_workout_draft` with the current `draftId` and revision `2`. In **REVISION REVIEW**, highlight **AGENT · EVALUATED**, the **Under 4→5 reps** change, the available-time error, and **TRADEOFF**. | “The agent evaluates revision two—not an earlier copy. It identifies the changed block and the time violation, then asks Cadence for bounded recommendations before sacrificing threshold work.” |
| **1:52–2:17** | Show **CHOOSE A REPAIR**, **PRIMARY RECOMMENDATION**, and **ALTERNATIVE**. Then let the agent call `revise_workout_draft` on revision `2` with `fit_constraints` and priorities `preserve_threshold_time` and `preserve_cooldown`. Finish on **CADENCE REPAIR · R02→R03**, **Set recovery 3→2 reps**, **59 MIN**, **56 TSS**, and the passing Cadence Check. | “Cadence does not just reject the edit. It exposes the tradeoffs, then chooses a bounded repair that removes one easy recovery repeat while preserving twenty-eight minutes of threshold work and the ten-minute cooldown.” |
| **2:17–2:31** | Let the agent call `validate_workout_draft` with the returned `draftId` and exact revision `3`. Hold on **CHECKED · AWAITING APPROVAL**, **Checked R03 · awaiting you**, the passing Cadence Check, and the fingerprint **R03 · 59 MIN · 56 LOAD · INDOOR**. | “Cadence validates that exact revision against the confirmed rider context and its time, load, FTP, and cooldown boundaries. Revision three is checked, but approval still belongs to me.” |
| **2:31–2:42** | Click **APPROVE EXACT REVISION**, then **.ZWO ↓**. End on **APPROVED · EXPORT READY** and the unchanged fingerprint while the download appears. | “I approve the reviewed fingerprint and export the indoor workout. The agent collaborated, Cadence enforced the boundaries, and the athlete made the final decision.” |

## Demonstration prompt

Prepare this in ChatGPT before recording. Once the tools have been shown, hold on the prompt for one to two seconds and send it:

> Use Cadence to create a 60-minute indoor workout for a rider with an FTP of 286 watts. Target threshold variability around 95% FTP, keep training load below 75, and include a 10-minute cooldown. Create the draft and stop so I can edit it. After I say I’m done, evaluate my exact current revision, repair any constraint conflicts while preserving threshold time and the cooldown, validate the repaired revision, and leave final approval to me.

After the athlete edit, use this short instruction:

> Evaluate my exact current revision. If it violates a constraint, ask Cadence to fit the constraints while preserving threshold time and the 10-minute cooldown. Then validate the exact repaired revision for my review.

## Expected tool sequence

1. `inspect_workout_studio({})`
2. `set_workout_context({ goal: "ftp", availableMinutes: 60, rideEnvironment: "indoor", recentTraining: "low", ftpWatts: 286 })`
3. `propose_workout_from_intent({ trainingGoal: "threshold_variability", targetFtpPercent: 95, constraints: { availableMinutes: 60, maxTrainingLoad: 75, cooldownMinutes: 10, preserveProtectedSession: true } })`
4. Human edit: **Under repetitions 4 → 5**
5. `evaluate_workout_draft({ draftId, revision: 2 })`
6. `revise_workout_draft({ draftId, revision: 2, objective: "fit_constraints", priorities: ["preserve_threshold_time", "preserve_cooldown"] })`
7. `validate_workout_draft({ draftId, revision: 3 })`
8. Human click: **APPROVE EXACT REVISION**
9. Human click: **.ZWO ↓**

Do not narrate tool payloads or IDs. Let the visible tool activity and revision labels prove the integration while the voiceover explains why each step matters.

## Remotion production

The editable Remotion project lives in [`../video`](../video). The planned review-ready 1080p deliverable is [`../artifacts/cadence-webmcp-demo.mp4`](../artifacts/cadence-webmcp-demo.mp4); Remotion also writes its local render to `video/out/cadence-webmcp-demo.mp4`. Do not describe the deliverable as complete until the file exists at the documented path and the final render has been reviewed. The composition includes scene-level voiceover and timed captions and incorporates the visible Cadence recommendation before the R03 repair. Its product visuals should be captured from the current public deployment while exercising the real WebMCP and human UI flows; no reconstructed product interface should be used.

## Recording guardrails

- Do not use **RUN SAFE SAMPLE** in the final take; it skips the required athlete edit and Cadence-owned repair story.
- Keep at least the native `inspect_workout_studio`, `propose_workout_from_intent`, and `validate_workout_draft` call activity readable. The on-page catalog alone is not sufficient proof of WebMCP execution.
- Keep the complete take on the single Studio workflow; do not spend the ending on reset or alternate routes.
- Trim waiting time, but do not cut away from the visible transition from R02 failure to R03 repair.
- Keep the final approved fingerprint visible long enough to read.
- Stop by **2:45**. If a take runs long, shorten the alternatives shot before cutting any required step.
