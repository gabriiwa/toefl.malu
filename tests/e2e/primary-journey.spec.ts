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
