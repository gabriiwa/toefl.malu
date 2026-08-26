import { expect, test } from '@playwright/test';

test('dashboard, practice, and diagnostic journey', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main')).toHaveAttribute('data-hydrated', 'true');
  await expect(page.getByRole('heading', { name: 'Good morning, Malu.' })).toBeVisible();
  await expect(page.getByText('106/120').first()).toBeVisible();
  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await expect(page).toHaveURL(/\/practice$/);
  await expect(page.locator('main')).toHaveAttribute('data-hydrated', 'true');
  await page.getByRole('button', { name: /It presents the central claim/ }).click();
  await page.getByRole('button', { name: 'Submit answer' }).click();
  await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await page.getByText('Complete the four-skill diagnostic').click();
  await expect(page.getByRole('heading', { name: 'Find your true starting point' })).toBeVisible();
  await page.getByRole('button', { name: /Begin diagnostic/ }).click();
  await expect(page.getByText('Section 1 of 4')).toBeVisible();
});

test('speaking studio handles unavailable microphone permission', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await context.clearPermissions(); await page.goto('/');
  await page.getByRole('link', { name: 'Speaking studio', exact: true }).click();
  await expect(page).toHaveURL(/\/speaking$/);
  await expect(page.locator('main')).toHaveAttribute('data-hydrated', 'true');
  await page.waitForTimeout(1000);
  expect(errors).toEqual([]);
  await page.getByRole('button', { name: /Test microphone/ }).click();
  await expect(page.getByRole('alert')).toContainText(/permission|microphone/i);
});

test('formerly inactive controls now change the product state', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main')).toHaveAttribute('data-hydrated', 'true');

  await page.getByRole('button', { name: 'Notifications' }).click();
  await expect(page.getByText('12 vocabulary cards are ready for review.')).toBeVisible();
  await page.getByRole('button', { name: 'Mark all read' }).click();
  await expect(page.getByRole('status')).toContainText('marked as read');

  await page.goto('/plan');
  await expect(page.locator('main')).toHaveAttribute('data-hydrated', 'true');
  await page.getByRole('button', { name: /Adjust schedule/ }).click();
  await page.getByLabel('Session length').selectOption('45');
  await page.getByRole('button', { name: 'Save schedule' }).click();
  await expect(page.getByRole('status')).toContainText('45-minute sessions');

  await page.goto('/learn');
  await expect(page.locator('main')).toHaveAttribute('data-hydrated', 'true');
  await page.getByRole('button', { name: 'Speaking', exact: true }).click();
  await expect(page.getByText('Interview: Develop an Answer')).toBeVisible();
  await expect(page.getByText('Write a Clear Email')).toHaveCount(0);

  await page.goto('/mistakes');
  await expect(page.locator('main')).toHaveAttribute('data-hydrated', 'true');
  await page.getByRole('button', { name: 'Speaking', exact: true }).click();
  await page.getByRole('button', { name: 'Review', exact: true }).click();
  await page.getByRole('button', { name: 'Mark reviewed' }).click();
  await expect(page.getByText('Reviewed', { exact: true })).toBeVisible();

  await page.goto('/settings');
  await expect(page.locator('main')).toHaveAttribute('data-hydrated', 'true');
  await page.getByLabel('Larger interface text').check();
  await expect(page.locator('main')).toHaveClass(/coach-large-text/);
});
