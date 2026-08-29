# Required video script

Target runtime: **2:42**. Keep the screen recording continuous where practical, but trim tool latency and cursor travel. Use the public root `/`; it opens directly into Split Studio with the score, Cadence Check, revision fingerprint, and decision gate visible while the workout changes.

## Before recording

- Open the public deployment in ChatGPT's in-app browser and reset the synthetic demo.
- Set browser zoom so the tool panel, score, Cadence Check, and decision gate are readable.
- Have the demonstration prompt ready to paste.
- Keep the Downloads folder visible after the recording so the final `.zwo` download can be verified without fumbling.
- Do one dry run. The intended revision sequence is proposal **R01** → athlete edit **R02** → Cadence repair and validation **R03**.

## 2:42 run of show

| Time | On screen | Narration |
| --- | --- | --- |
| **0:00–0:12** | Start on the empty Workout Studio. Hold briefly on the visual score area, synthetic readiness, protected Saturday ride, and locked decision gate. | “Cadence is a shared workout canvas. An agent can help shape the session, Cadence owns the training boundaries, and the athlete alone approves the exact workout that leaves the studio.” |
| **0:12–0:28** | Open **VIEW 7 TOOLS**. Show the browser-discovered page tools and scroll just enough to reveal inspection, proposal, evaluation, repair, and validation. Point to **HUMAN DECISION GATE**, then close the inspector. | “Through WebMCP, the browser discovers seven narrow page tools—no DOM guessing. They share Cadence’s application services, and none can approve or export.” |
| **0:28–0:48** | Paste the demo prompt into ChatGPT. Let the agent call `inspect_workout_studio`. Highlight the returned missing inputs and the matching visible context card. Reply: **286 watts, indoors.** Let the agent call `set_workout_context` with the complete five-field context. | “The agent first inspects the bounded planning context. Cadence already knows the FTP goal, sixty available minutes, and low recent training; it asks for the two missing facts. I confirm 286 watts and an indoor ride, and that same context is visibly locked into Studio.” |
| **0:48–1:13** | Let the agent call `propose_workout_from_intent`. Hold on **CADENCE SELECTED · OVER UNDER**, the rendered blocks, 60-minute metric, load below 75, 10-minute cooldown, and protected ride. Briefly open **2 alternatives considered**. | “Now the agent supplies intent: threshold variability around ninety-five percent FTP, load below seventy-five, a ten-minute cooldown, and Saturday protected. Cadence selects an approved over-under template, fits the exact blocks, explains the choice, and shows the rejected alternatives.” |
| **1:13–1:32** | In the human interval editor, change **Under** repetitions from **4** to **5**. Hold on the diff marker, **R02**, **64 MIN**, red duration meter, and disabled approval state. | “I can still edit the shared artifact directly. I deliberately add a fifth Under repetition. That creates revision two and pushes the workout to sixty-four minutes, so Cadence immediately blocks approval.” |
| **1:32–1:52** | Ask ChatGPT: **Evaluate my exact current revision.** Let it call `evaluate_workout_draft` with the current `draftId` and revision `2`. Highlight the agent evaluation, changed block, time violation, and proposed tradeoff. | “The agent evaluates revision two—not an earlier copy. It identifies the changed block and the time violation, then recommends recovering time from easy recovery before sacrificing threshold work.” |
| **1:52–2:17** | Let the agent call `revise_workout_draft` on revision `2` with `fit_constraints` and priorities `preserve_threshold_time`, `preserve_cooldown`, and `protect_upcoming_ride`. Highlight **CADENCE REPAIR · R02→R03**, the changed recovery, cleared errors, cooldown, and protected ride. | “I ask it to fit the constraints while preserving threshold time, the cooldown, and Saturday. The agent requests the outcome, but Cadence chooses the concrete repair. It removes one easy recovery repetition, records revision three, and keeps the quality blocks and ten-minute cooldown intact.” |
| **2:17–2:31** | Let the agent call `validate_workout_draft` with the returned `draftId` and exact revision `3`. Hold on **CHECKED · AWAITING APPROVAL**, the passing Cadence Check, and the `R03` fingerprint. | “Cadence validates that exact revision against FTP, environment, readiness, time, load, cooldown, and the protected ride. The fingerprint now says revision three: checked, but still awaiting me.” |
| **2:31–2:42** | Click **APPROVE EXACT REVISION**, then **.ZWO ↓**. End on **APPROVED · EXPORT READY** and the unchanged fingerprint while the download appears. | “I approve the reviewed fingerprint and export the indoor workout. The agent collaborated, Cadence enforced the boundaries, and the athlete made the final decision.” |

## Demonstration prompt

Paste this once the tools have been shown:

> Ask me for my current FTP and whether I’m riding indoors or outdoors. Then design a 60-minute workout for threshold variability around 95% FTP, keep the training load below 75, protect Saturday’s ride, and include a 10-minute cooldown. Let me edit it, evaluate my changes, and repair any constraint conflicts before I approve it.

When the agent asks for the missing facts, answer:

> 286 watts, indoors.

After the athlete edit, use this short instruction:

> Evaluate my exact current revision. If it violates a constraint, ask Cadence to fit the constraints while preserving threshold time, the 10-minute cooldown, and Saturday’s protected ride. Then validate the exact repaired revision for my review.

## Expected tool sequence

1. `inspect_workout_studio({})`
2. `set_workout_context({ goal: "ftp", availableMinutes: 60, rideEnvironment: "indoor", recentTraining: "low", ftpWatts: 286 })`
3. `propose_workout_from_intent({ trainingGoal: "threshold_variability", targetFtpPercent: 95, constraints: { availableMinutes: 60, maxTrainingLoad: 75, cooldownMinutes: 10, preserveProtectedSession: true } })`
4. Human edit: **Under repetitions 4 → 5**
5. `evaluate_workout_draft({ draftId, revision: 2 })`
6. `revise_workout_draft({ draftId, revision: 2, objective: "fit_constraints", priorities: ["preserve_threshold_time", "preserve_cooldown", "protect_upcoming_ride"] })`
7. `validate_workout_draft({ draftId, revision: 3 })`
8. Human click: **APPROVE EXACT REVISION**
9. Human click: **.ZWO ↓**

Do not narrate tool payloads or IDs. Let the visible tool activity and revision labels prove the integration while the voiceover explains why each step matters.

## Recording guardrails

- Do not use **RUN SAFE SAMPLE** in the final take; it skips the required athlete edit and Cadence-owned repair story.
- Keep the complete take on the single Studio workflow; do not spend the ending on reset or alternate routes.
- Trim waiting time, but do not cut away from the visible transition from R02 failure to R03 repair.
- Keep the final approved fingerprint visible long enough to read.
- Stop by **2:45**. If a take runs long, shorten the alternatives shot before cutting any required step.
