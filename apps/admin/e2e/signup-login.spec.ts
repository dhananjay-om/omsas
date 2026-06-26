import { expect, test } from '@playwright/test';

test.describe('Signup → Login → Dashboard', () => {
  test('happy path', async ({ page }) => {
    const email = `e2e_${Date.now()}@example.com`;
    const password = 'correct-horse-battery-staple';

    await page.goto('/signup');
    await page.getByLabel('Your name').fill('E2E User');
    await page.getByLabel('Organization name').fill('E2E Org');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel(/Password/).fill(password);
    await page.getByRole('button', { name: /Create account/ }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();
  });

  test('login with wrong password shows error', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('not-a-real-user@example.com');
    await page.getByLabel('Password').fill('wrong-password-attempt');
    await page.getByRole('button', { name: /Sign in/ }).click();

    await expect(page.getByRole('alert')).toContainText(/Invalid email or password/i);
  });
});
