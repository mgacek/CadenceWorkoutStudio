# Cadence WebMCP video

Editable Remotion production for the required 2:42 challenge video. The composition follows `docs/VIDEO_SCRIPT.md` and demonstrates tool discovery, context confirmation, proposal, a deliberate athlete constraint violation, exact-revision evaluation, Cadence's repair recommendation and concrete repair, validation, human approval, and `.zwo` export.

The product visuals are captures from the current public deployment at `https://cadence-workout-studio.mattgacek598.chatgpt.site/`, recorded on 2026-08-29 while exercising the real WebMCP and human UI flows. They are not a reconstructed product interface.

## Commands

Install dependencies:

```console
npm i
```

Generate the local macOS voiceover clips:

```console
npm run voiceover
```

Open Remotion Studio:

```console
npm run dev
```

Render the final video:

```console
npm run render
```

The output is written to `out/cadence-webmcp-demo.mp4` at 1920×1080, 30 fps, and 2:42.

Render the representative QA still:

```console
npm run still
```
