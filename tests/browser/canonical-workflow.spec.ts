import { expect, test, type Page } from '@playwright/test';

type ToolName =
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

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Production Smoke Over-Unders' })).toBeVisible();
  await expect(page.getByText(/approved · export ready/i)).toBeVisible();
  await expect(page.locator('.split-decision code')).toHaveText(approvedFingerprint ?? '');
});
