// @ts-check
import { test, expect } from '@playwright/test';

test('register + prefs ui flow (mocked interactions)', async ({ page }) => {
  // This assumes API is running on localhost:5000 and frontend on :5173
  await page.goto('http://localhost:5173/');
  await page.getByPlaceholder('Användarnamn').fill('alice');
  await page.getByPlaceholder('Lösenord (klartext)').fill('pw');
  await page.getByRole('button', { name: 'Registrera' }).click();
  await expect(page.getByText('Välkommen, alice')).toBeVisible();
});
