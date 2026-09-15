import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { Decoder, Stream } from '@garmin/fitsdk';

type ToolName =
  | 'inspect_workout_studio'
  | 'set_workout_context'
  | 'propose_workout_from_intent'
  | 'replace_workout_blocks'
  | 'evaluate_workout_draft'
  | 'revise_workout_draft'
  | 'validate_workout_draft';

async function invokeTool<T>(page: Page, name: ToolName, input: Record<string, unknown>): Promise<T> {
  return page.evaluate(async ({ toolName, toolInput }) => {
    const cadenceWindow = window as typeof window & {
      __cadenceWebMCP?: { invoke: (name: ToolName, input: Record<string, unknown>) => Promise<unknown> };
    };
    if (!cadenceWindow.__cadenceWebMCP) throw new Error('Cadence browser tool bridge is unavailable.');
    return cadenceWindow.__cadenceWebMCP.invoke(toolName, toolInput);
  }, { toolName: name, toolInput: input }) as Promise<T>;
}

test('canonical workout workflow persists the exact human-approved revision', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^reset$/i }).click();
  await expect(page.getByText('SYNTHETIC DEMO', { exact: true })).toBeVisible();

  const inspected = await invokeTool<{ currentDraft: unknown }>(page, 'inspect_workout_studio', {});
  expect(inspected.currentDraft).toBeNull();

  await invokeTool(page, 'set_workout_context', {
    goal: 'ftp',
    availableMinutes: 60,
    rideEnvironment: 'indoor',
    recentTraining: 'low',
    ftpWatts: 286,
  });

  const proposal = await invokeTool<{ draftId: string; revision: number; blocks: Array<Record<string, unknown>> }>(page, 'propose_workout_from_intent', {
    trainingGoal: 'threshold_variability',
    name: 'Production Smoke Over-Unders',
    intent: 'A 60-minute over-under workout around 95% FTP with a protected Saturday ride and a 10-minute cooldown.',
    targetFtpPercent: 95,
    constraints: {
      availableMinutes: 60,
      maxTrainingLoad: 75,
      cooldownMinutes: 10,
      preserveProtectedSession: true,
    },
  });

  const editedBlocks = proposal.blocks.map((block) => block.type === 'warmup'
    ? { ...block, durationMinutes: Number(block.durationMinutes) + 5 }
    : block);
  const edited = await invokeTool<{ draftId: string; revision: number }>(page, 'replace_workout_blocks', {
    draftId: proposal.draftId,
    revision: proposal.revision,
    blocks: editedBlocks,
  });
  await expect(page.locator('.split-preview-head code')).toContainText('65 MIN');

  await invokeTool(page, 'evaluate_workout_draft', edited);
  const repaired = await invokeTool<{ draftId: string; revision: number }>(page, 'revise_workout_draft', {
    ...edited,
    objective: 'fit_constraints',
    priorities: ['preserve_threshold_time', 'preserve_cooldown', 'protect_upcoming_ride'],
  });
  await invokeTool(page, 'validate_workout_draft', repaired);

  await page.getByRole('button', { name: /approve exact revision/i }).click();
  await expect(page.getByText(/approved · export ready/i)).toBeVisible();
  const approvedFingerprint = await page.locator('.split-decision code').textContent();
  expect(approvedFingerprint).toContain('60 MIN');

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /\.fit/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('production-smoke-over-unders.fit');
  await expect(page.locator('.split-trace > div:not(.split-section-heading)')).toHaveCount(9);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Production Smoke Over-Unders' })).toBeVisible();
  await expect(page.getByText(/approved · export ready/i)).toBeVisible();
  await expect(page.locator('.split-decision code')).toHaveText(approvedFingerprint ?? '');
});

test('ordinary UI validates, approves, exports, and reloads without WebMCP', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^reset$/i }).click();
  await page.getByRole('button', { name: /^FTP/i }).click();
  await expect(page.getByRole('heading', { name: 'North Ridge Over-Unders' })).toBeVisible();

  await expect(page.locator('.split-score .split-interval > b')).toHaveText(['Progressive warmup', 'Over', 'Under', 'Set recovery', 'Over', 'Under', 'Set recovery', 'Over', 'Under', 'Set recovery', 'Over', 'Under', 'Cooldown']);
  await expect(page.getByRole('button', { name: /\.fit/i })).toBeDisabled();
  await page.getByRole('button', { name: /validate exact revision/i }).click();
  await expect(page.getByText(/checked .* awaiting you/i)).toBeVisible();
  await page.getByRole('button', { name: /approve exact revision/i }).click();
  await expect(page.getByText(/approved · export ready/i)).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /\.fit/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('north-ridge-over-unders.fit');
  const decoder = new Decoder(Stream.fromBuffer(await readFile((await download.path())!)));
  expect(decoder.checkIntegrity()).toBe(true);
  expect(decoder.read().errors).toEqual([]);

  await page.reload();
  await expect(page.getByText(/approved · export ready/i)).toBeVisible();
});

test('WebMCP inspector keeps action feedback in the modal and copies the staged workflow prompt', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:3000' });
  await page.goto('/');
  await page.getByRole('button', { name: /webmcp/i }).click();

  const dialog = page.getByRole('dialog', { name: /workout speaks webmcp/i });
  await dialog.getByRole('button', { name: /copy prompt/i }).click();
  await expect(dialog.getByRole('status')).toContainText('Prompt copied');
  await expect(page.locator('.studio-toast')).toHaveCount(0);

  const copiedPrompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiedPrompt).toContain('60-minute indoor workout');
  expect(copiedPrompt).toContain('FTP of 286 watts');
  expect(copiedPrompt).toContain('Create the draft and stop so I can edit it.');
  expect(copiedPrompt).toContain('evaluate my exact current revision');
  expect(copiedPrompt).toContain('leave final approval to me');

  await dialog.getByRole('button', { name: /run safe sample/i }).click();
  await expect(dialog.getByRole('status')).toContainText('Safe WebMCP sample rendered');
  await expect(page.locator('.studio-toast')).toHaveCount(0);
});

test('Split Studio remains usable without horizontal overflow at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Shape the effort.' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
