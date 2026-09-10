import { expect, request as requestFactory, test } from '@playwright/test';
import { questionBank } from '@/content';
import { diagnostic2026, selectBlueprintPool } from '@/config/test-blueprints';

const baseURL = 'http://localhost:3000';
async function gotoCommitted(page: import('@playwright/test').Page, url: string) {
  try {
    await page.goto(url, { waitUntil: 'commit' });
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('net::ERR_ABORTED')) throw error;
  }
}

async function signedInClient() {
  const client = await requestFactory.newContext({ baseURL });
  await client.get('/signin-with-chatgpt?return_to=/', { maxRedirects: 0 });
  return client;
}

test('a new student completes the first-run study journey without fabricated scores', async ({ browser }) => {
  test.setTimeout(60_000);
  const context = await browser.newContext({ permissions: ['microphone'] });
  const page = await context.newPage();
  await gotoCommitted(page, '/signin-with-chatgpt?return_to=/');
  await page.request.delete('/api/account');
  await gotoCommitted(page, '/');
  await page.waitForURL('/onboarding');
  await expect(page.getByRole('heading', { name: 'Build your starting plan' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Desired score').fill('100');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Create my plan' }).click();
  await page.waitForURL('/diagnostic');

  const diagnosticResponse = await page.request.get('/api/questions?mode=diagnostic');
  const diagnostic = await diagnosticResponse.json() as { questions: Array<{
    taskType: string; chunks?: string[]; options?: Array<{ id: string }>;
  }> };
  await page.getByRole('button', { name: 'Begin diagnostic' }).click();
  for (let index = 0; index < diagnostic.questions.length; index += 1) {
    const item = diagnostic.questions[index];
    await expect(page.getByText(`Item ${index + 1} of ${diagnostic.questions.length}`, { exact: false })).toBeVisible();
    if (item.options?.length) {
      await page.getByRole('radio').first().check();
    } else if (item.chunks?.length) {
      for (const chunk of item.chunks) await page.getByRole('button', { name: chunk, exact: true }).click();
    } else if (item.taskType === 'Take an Interview') {
      await page.getByRole('button', { name: 'Record response' }).click();
      await page.waitForTimeout(800);
      await page.getByRole('button', { name: 'Stop' }).click();
      await expect(page.getByText('Recording captured.')).toBeVisible();
    } else {
      await page.getByPlaceholder('Write your response…').fill('This response explains the situation clearly, gives a specific relevant example, and proposes a practical next step for everyone involved.');
    }
    await page.getByRole('button', { name: index === diagnostic.questions.length - 1 ? 'Finish diagnostic' : 'Save and continue' }).click();
  }

  await expect(page.getByRole('heading', { name: 'Your scored evidence is saved' })).toBeVisible();
  await expect(page.getByText('A total needs scored evidence from all four sections.')).toBeVisible();
  for (const sectionName of ['reading', 'listening', 'writing']) {
    const card = page.getByText(sectionName, { exact: true }).locator('..');
    await expect(card.getByText('—', { exact: true })).toHaveCount(0);
  }
  const speakingCard = page.getByText('speaking', { exact: true }).locator('..');
  await expect(speakingCard.getByText('—', { exact: true })).toBeVisible();
  await expect(speakingCard.getByText('Unavailable until speech feedback is configured.')).toBeVisible();

  await page.getByRole('link', { name: 'Open dashboard' }).click();
  await page.waitForURL('/');
  await expect(page.getByText('A total appears after every section has scored evidence.')).toBeVisible();
  await expect(page.getByText('100/120')).toBeVisible();

  const questionPromise = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === '/api/questions'
      && url.searchParams.get('mode') === 'practice'
      && !url.searchParams.has('taskType');
  });
  await page.getByRole('link', { name: 'Continue studying' }).click();
  await page.waitForURL('/practice');
  const questionResponse = await questionPromise;
  const served = await questionResponse.json() as { question: { id: string; options: Array<{ id: string }> } };
  const source = questionBank.find((item) => item.id === served.question.id);
  const wrong = served.question.options.find((option) => option.id !== source?.correctAnswer)?.id;
  if (!wrong) throw new Error('No wrong option available for persistence journey');
  await page.getByRole('button', { name: new RegExp(`^${wrong.toUpperCase()}`) }).click();
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByText('Review this distinction')).toBeVisible();

  await page.goto('/speaking');
  await expect(page.getByRole('heading', { name: 'Listen & Repeat' })).toBeVisible();
  await page.getByRole('button', { name: 'Test microphone' }).click();
  await page.getByRole('button', { name: 'Start recording' }).click();
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Stop recording' }).click();
  await expect(page.getByRole('alert')).toContainText('Speech-to-text is not configured');
  await expect(page.getByText('Transcribing your recording…')).toHaveCount(0);
  await expect(page.getByText('Feedback unavailable until a real transcription is produced.')).toBeVisible();
  await context.close();
});

test('a plain-text 500 shows a practice error instead of a permanent spinner', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.route('**/api/questions?*', async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('mode') === 'practice' && !url.searchParams.has('taskType')) {
      await route.fulfill({ status: 500, contentType: 'text/plain', body: 'upstream failed' });
      return;
    }
    await route.continue();
  });

  await gotoCommitted(page, '/signin-with-chatgpt?return_to=%2Fpractice');
  await page.waitForURL('/practice');
  await expect(page.getByRole('alert')).toContainText('Practice question could not be loaded.');
  await expect(page.getByText('Selecting your next question…')).toHaveCount(0);
  await context.close();
});

test('saved learning evidence keeps a returning student on the dashboard without profile settings', async ({ browser }) => {
  const client = await signedInClient();
  await client.delete('/api/account');
  const practice = questionBank.find((item) => item.options?.length === 4);
  expect(practice).toBeTruthy();
  const saved = await client.post('/api/responses', { data: {
    questionId: practice!.id,
    answer: practice!.correctAnswer,
    timeSpentSeconds: 10,
  } });
  expect(saved.ok()).toBeTruthy();

  const context = await browser.newContext({ storageState: await client.storageState() });
  const page = await context.newPage();
  await gotoCommitted(page, '/');
  await page.waitForTimeout(1_000);
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: /Good morning/ })).toBeVisible();
  await context.close();
  await client.dispose();
});

test('different diagnostic answers persist section evidence and generate a visible study plan', async ({ browser }) => {
  const high = await signedInClient();
  await high.delete('/api/account');

  const bankResponse = await high.get('/api/questions?mode=diagnostic');
  expect(bankResponse.ok()).toBeTruthy();
  const bank = await bankResponse.json() as { blueprint: { id: string }; questions: Array<{ id: string; section: string; chunks?: string[]; options?: Array<{ id: string }> }> };
  expect(bank.blueprint.id).toBe(diagnostic2026.id);
  expect(bank.questions.map((item) => item.id)).toEqual(selectBlueprintPool(diagnostic2026, questionBank).map((item) => item.id));

  async function finishDiagnostic(client: typeof high, correct: boolean) {
    const start = await client.post('/api/tests', { data: { action: 'start', blueprintId: bank.blueprint.id, strict: false } });
    expect(start.ok()).toBeTruthy();
    const attemptId = (await start.json() as { attempt: { id: string } }).attempt.id;
    for (const item of bank.questions) {
      const source = questionBank.find((question) => question.id === item.id);
      const answer = item.options?.length
        ? correct ? source?.correctAnswer : item.options.find((option) => option.id !== source?.correctAnswer)?.id
        : item.chunks?.length
          ? correct ? source?.correctAnswer : [...item.chunks].reverse().join(' ')
          : 'This developed response addresses the situation with a clear explanation, a specific example, and a practical next step for the people involved.';
      const response = await client.post('/api/responses', { data: { questionId: item.id, answer, attemptId, timeSpentSeconds: 30 } });
      expect(response.ok(), `${item.id}: ${await response.text()}`).toBeTruthy();
    }
    const finish = await client.post('/api/diagnostic', { data: { attemptId } });
    expect(finish.ok()).toBeTruthy();
    const prediction = (await finish.json() as { prediction: {
      total: number | null;
      sections: Record<'reading' | 'listening' | 'speaking' | 'writing', { score: number | null }>;
    } }).prediction;
    expect(prediction.total).toBeNull();
    expect(prediction.sections.speaking.score).toBeNull();
    expect(prediction.sections.writing.score).not.toBeNull();
    const scores = await client.get('/api/scores');
    expect((await scores.json() as { snapshots: unknown[] }).snapshots).toEqual([]);
    return (prediction.sections.reading.score ?? 0) + (prediction.sections.listening.score ?? 0);
  }

  const highScore = await finishDiagnostic(high, true);
  await high.delete('/api/account');
  const lowScore = await finishDiagnostic(high, false);
  expect(highScore).toBeGreaterThan(lowScore);
  const highRows = await high.get('/api/responses');
  expect((await highRows.json() as { responses: unknown[] }).responses).toHaveLength(bank.questions.length);
  const planResponse = await high.get('/api/study-plan');
  expect(planResponse.ok()).toBeTruthy();
  const generated = (await planResponse.json() as { plan: { days: Array<{ day: string; minutes: number; focus: { section: string; skill: string }; activities: string[] }> } }).plan;
  expect(generated.days.length).toBeGreaterThan(0);
  expect(generated.days[0].activities).toContain('Focused lesson');

  const context = await browser.newContext({ storageState: await high.storageState() });
  const page = await context.newPage();
  await page.goto('/plan');
  await expect(page.getByRole('heading', { name: 'Your study plan' })).toBeVisible();
  await expect(page.getByText('Focused lesson').first()).toBeVisible();
  await expect(page.getByText('PLAN LOGIC')).toBeVisible();
  await page.goto('/learn');
  await expect(page.getByRole('heading', { name: 'Learn the test deeply' })).toBeVisible();
  await expect(page.getByText('12 courses with explanations, worked examples, strategies, exercises, and mastery checks.')).toBeVisible();
  await page.getByRole('button', { name: /Read an Academic Passage/ }).click();
  await expect(page.getByRole('heading', { name: 'Worked example' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Guided exercise' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Independent exercise' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mastery check' })).toBeVisible();
  await context.close();
  await high.dispose();
});

test('a resumed diagnostic accepts the next answer after a page reload', async ({ browser }) => {
  const client = await signedInClient();
  await client.delete('/api/account');
  const bankResponse = await client.get('/api/questions?mode=diagnostic');
  const bank = await bankResponse.json() as { blueprint: { id: string } };
  const started = await client.post('/api/tests', { data: { action: 'start', blueprintId: bank.blueprint.id, strict: false } });
  expect(started.ok()).toBeTruthy();

  const context = await browser.newContext({ storageState: await client.storageState() });
  const page = await context.newPage();
  await page.goto('/diagnostic');
  await expect(page.getByText(/Item 1 of/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Item 1 of/)).toBeVisible();
  await page.getByRole('radio').first().check();
  const saved = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/responses' && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Save and continue' }).click();
  expect((await saved).status()).toBe(201);
  await expect(page.getByText(/Item 2 of/)).toBeVisible();
  await context.close();
  await client.dispose();
});

test('strict attempt survives reload and locks the tutor on the server', async () => {
  const client = await signedInClient();
  await client.delete('/api/account');
  const start = await client.post('/api/tests', { data: { action: 'start', blueprintId: 'toefl-ibt-2026-mini-v1', strict: true } });
  expect(start.ok()).toBeTruthy();
  const attempt = (await start.json() as { attempt: { id: string; expiresAt: string } }).attempt;
  await client.put('/api/tests', { data: { attemptId: attempt.id, runtimeState: { questionIndex: 7, answers: { saved: 'b' } } } });
  const resumed = await client.get('/api/tests');
  const state = await resumed.json() as { attempt: { expires_at: string; runtime_state: { questionIndex: number } } };
  expect(state.attempt.runtime_state.questionIndex).toBe(7);
  expect(state.attempt.expires_at).toBe(attempt.expiresAt);
  const tutor = await client.post('/api/tutor', { data: { message: 'Give me the answer.', activeTest: false, context: {} } });
  expect(tutor.status()).toBe(423);
  await client.dispose();
});

test('account deletion removes persisted data and every stored audio object', async () => {
  const client = await signedInClient();
  await client.delete('/api/account');
  const upload = await client.post('/api/recordings', {
    multipart: {
      audio: { name: 'response.webm', mimeType: 'audio/webm', buffer: Buffer.alloc(1_024, 1) },
      durationMs: '1000', storageConsent: 'true', trainingConsent: 'false',
    },
  });
  expect(upload.status()).toBe(201);
  const recording = await upload.json() as { id: string; playbackUrl: string };
  expect((await client.get(recording.playbackUrl)).ok()).toBeTruthy();
  const practice = questionBank.find((item) => item.options?.length === 4);
  expect(practice).toBeTruthy();
  await client.post('/api/responses', { data: { questionId: practice!.id, answer: practice!.correctAnswer, timeSpentSeconds: 10 } });
  expect((await client.delete('/api/account')).ok()).toBeTruthy();
  expect((await client.get(recording.playbackUrl)).status()).toBe(404);
  expect((await client.get('/api/responses').then((response) => response.json()) as { responses: unknown[] }).responses).toEqual([]);
  expect((await client.get('/api/recordings').then((response) => response.json()) as { recordings: unknown[] }).recordings).toEqual([]);
  await client.dispose();
});

test('an unconfigured transcription provider refuses instead of fabricating text', async () => {
  const client = await signedInClient();
  await client.delete('/api/account');
  const response = await client.post('/api/transcribe', { multipart: { audio: { name: 'response.webm', mimeType: 'audio/webm', buffer: Buffer.alloc(1_024, 1) } } });
  expect(response.status()).toBe(503);
  expect(await response.json()).toMatchObject({ configured: false });
  await client.dispose();
});

test('an unconfigured tutor refuses instead of returning a canned reply', async () => {
  const client = await signedInClient();
  await client.delete('/api/account');
  const response = await client.post('/api/tutor', { data: { message: 'How can I improve this answer?', context: {} } });
  expect(response.status()).toBe(503);
  expect(await response.json()).toMatchObject({ configured: false });
  await client.dispose();
});

test('writing and speaking practice rotate after each saved response', async () => {
  const client = await signedInClient();
  await client.delete('/api/account');

  async function nextTask(taskType: string) {
    const response = await client.get(`/api/questions?mode=practice&taskType=${encodeURIComponent(taskType)}`);
    expect(response.ok()).toBeTruthy();
    return (await response.json() as { question: { id: string } }).question;
  }

  const firstWriting = await nextTask('Write an Email');
  const savedWriting = await client.post('/api/responses', { data: {
    questionId: firstWriting.id,
    answer: 'Dear Coordinator, I am writing to explain the situation clearly, request your assistance, and suggest two practical times when I am available. Thank you for considering my request.',
    timeSpentSeconds: 60,
  } });
  expect(savedWriting.ok()).toBeTruthy();
  expect((await nextTask('Write an Email')).id).not.toBe(firstWriting.id);

  const firstSpeaking = await nextTask('Listen and Repeat');
  const savedSpeaking = await client.post('/api/responses', { data: {
    questionId: firstSpeaking.id,
    answer: 'A captured transcript for rotation coverage.',
    timeSpentSeconds: 10,
  } });
  expect(savedSpeaking.ok()).toBeTruthy();
  expect((await nextTask('Listen and Repeat')).id).not.toBe(firstSpeaking.id);
  await client.dispose();
});
