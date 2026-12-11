import { test, expect } from '@playwright/test';

const BASE = 'http://localhost:8000';

test('index.html renders core player elements', async ({ page }) => {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });

  await expect(page.locator('#episodesContainer')).toBeVisible();
  await expect(page.locator('#playerBar')).toBeVisible();
  await expect(page.locator('#audioPlayer')).toBeAttached();
  await expect(page.locator('#playLatestBtn')).toBeVisible();
  await expect(page.locator('#categoryBar')).toBeVisible();
  await expect(page.locator('#searchInput')).toBeVisible();
  await expect(page.locator('nav.masthead-nav a[href="about.html"]')).toBeVisible();

  await page.screenshot({ path: '/tmp/render-index.png', fullPage: true });

  expect(errors).toEqual([]);
});

test('about.html renders stats and segments', async ({ page }) => {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto(`${BASE}/about.html`, { waitUntil: 'networkidle' });

  await expect(page.locator('#about-content')).toBeVisible();
  await expect(page.locator('#statEpisodes')).toBeVisible();
  await expect(page.locator('#statHours')).toBeVisible();
  await expect(page.locator('#statFirst')).toBeVisible();
  await expect(page.locator('#statLatest')).toBeVisible();
  await expect(page.locator('#segmentList')).toBeVisible();
  await expect(page.locator('.about-back')).toBeVisible();

  await page.screenshot({ path: '/tmp/render-about.png', fullPage: true });

  expect(errors).toEqual([]);
});
