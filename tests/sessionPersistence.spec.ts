import { expect, test } from '@playwright/test';

test('session persists after closing and reopening the app until explicit logout', async ({ context }) => {
  const firstPage = await context.newPage();
  await firstPage.goto('/login');

  await firstPage.getByRole('button', { name: /log masuk tanpa akaun|demo/i }).click();
  await expect(firstPage).toHaveURL(/\/app$/);
  await expect(firstPage.getByText('PENETRATION TESTING AND ETHICAL HACKING').first()).toBeVisible();

  const stored = await firstPage.evaluate(() => ({
    localSession: localStorage.getItem('usas_student_session_cache'),
    tabSession: sessionStorage.getItem('usas_student_session_cache'),
  }));
  expect(stored.localSession).toBeTruthy();
  expect(stored.tabSession).toBeNull();

  // Simulate swiping away the PWA / closing the browser tab completely.
  await firstPage.close();

  // Reopen the app from start_url "/" in a brand-new tab (fresh empty sessionStorage).
  const reopenedPage = await context.newPage();
  await reopenedPage.goto('/');
  await expect(reopenedPage).toHaveURL(/\/app$/);
  await expect(reopenedPage.getByText('PENETRATION TESTING AND ETHICAL HACKING').first()).toBeVisible();

  // Open a second tab to verify cross-tab logout synchronization.
  const secondTab = await context.newPage();
  await secondTab.goto('/app');
  await expect(secondTab).toHaveURL(/\/app$/);

  // Explicit logout from the reopened tab clears storage and logs out both tabs.
  await reopenedPage.getByRole('button', { name: /open tools and export/i }).click();
  await reopenedPage.getByRole('button', { name: /log keluar|log out/i }).click();
  await reopenedPage.getByRole('button', { name: /ya, log keluar|yes, log out/i }).click();

  await expect(reopenedPage).toHaveURL(/\/login$/);
  await expect(secondTab).toHaveURL(/\/login$/);

  const afterLogout = await reopenedPage.evaluate(() => ({
    localSession: localStorage.getItem('usas_student_session_cache'),
    localTimetable: localStorage.getItem('usas_student_timetable_cache'),
  }));
  expect(afterLogout.localSession).toBeNull();
  expect(afterLogout.localTimetable).toBeNull();

  await reopenedPage.close();
  await secondTab.close();
});
