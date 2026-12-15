import { test, expect } from '@playwright/test';

async function collectErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

test('home renders hero, latest episode, grid and player', async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto('/index.html', { waitUntil: 'networkidle' });

  await expect(page.locator('#hero-heading')).toBeVisible();
  await expect(page.locator('#playLatestBtn')).toBeVisible();
  await expect(page.locator('#latestTitle')).not.toHaveText('Loading…');
  await expect(page.locator('#searchInput')).toBeVisible();
  await expect(page.locator('#chipRow .chip').first()).toBeVisible();
  await expect(page.locator('#episodeGrid episode-card').first()).toBeVisible();
  await expect(page.locator('podcast-player .player-bar')).toBeVisible();
  await expect(page.locator('nav.nav-links a[href="about/"]')).toBeVisible();

  const cardCount = await page.locator('#episodeGrid episode-card').count();
  expect(cardCount).toBeGreaterThan(1400);

  await page.screenshot({ path: '/tmp/render-index.png', fullPage: false });
  expect(errors).toEqual([]);
});

test('episode detail page renders from ?ep= and updates title', async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto('/episodes/?ep=full-show-halloween-costume-reveal-horror-fest-date-monster-laser-stories-10-30', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('#detailTitle')).not.toHaveText('Loading…');
  await expect(page.locator('#detailMeta')).toContainText('2026');
  await expect(page.locator('podcast-player .player-bar')).toBeVisible();
  await expect(page).toHaveTitle(/Second Date Update/);

  await page.screenshot({ path: '/tmp/render-episode.png' });
  expect(errors).toEqual([]);
});

test('episode detail with unknown id shows not-found', async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto('/episodes/?ep=no-such-episode', { waitUntil: 'networkidle' });
  await expect(page.locator('#detailTitle')).toHaveText('Episode not found');
  expect(errors).toEqual([]);
});

test('about page renders stats and segments', async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto('/about/', { waitUntil: 'networkidle' });

  await expect(page.locator('#about-heading')).toBeVisible();
  await expect(page.locator('#statEpisodes')).toHaveText(/^1,489$/);
  await expect(page.locator('#statHours')).not.toHaveText('—');
  await expect(page.locator('#segmentList li').first()).toBeVisible();

  await page.screenshot({ path: '/tmp/render-about.png' });
  expect(errors).toEqual([]);
});

test('404 page renders', async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto('/404.html', { waitUntil: 'networkidle' });
  await expect(page.locator('.not-found h1')).toHaveText('404');
  expect(errors).toEqual([]);
});
