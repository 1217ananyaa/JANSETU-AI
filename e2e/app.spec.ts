import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('JANSETU AI End-to-End, Responsive & Accessibility Verification', () => {
  test('verifies dashboard, bilingual/theme switch, analyzer, key pages, axe-core, and mobile/tablet/desktop viewports', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => consoleErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // 1. Desktop 1280x800
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Executive Dashboard/i })).toBeVisible();
    await expect(page.getByText('2,800 Active Records')).toBeVisible();

    // 2. WCAG 2.2 AA axe-core scan
    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    const serious = axeResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(serious).toEqual([]);

    // 3. Keyboard skip-to-content navigation
    await page.keyboard.press('Tab');
    await expect(page.getByText(/Skip to main content/i)).toBeFocused();

    // 4. Language switch EN -> HI -> EN & Theme toggle
    await page.getByRole('button', { name: 'हिंदी' }).click();
    await expect(page.getByRole('heading', { name: /कार्यकारी डैशबोर्ड/i })).toBeVisible();
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await page.getByRole('button', { name: /Switch to dark mode/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('button', { name: /Switch to light mode/i }).click();

    // 5. Guided Judge Demo Tour
    await page.getByRole('button', { name: /Experience JANSETU AI/i }).click();
    await expect(page.getByText(/Step 1: Executive Intelligence Dashboard/i)).toBeVisible();
    await page.getByRole('button', { name: /Next/i }).click();
    await expect(page).toHaveURL(/\/alerts/);
    await page.getByRole('button', { name: /Close guided demo/i }).click();

    // 6. Analyzer PII redaction & structured result
    await page.goto('/analyzer');
    await page.getByRole('button', { name: /Analyze Grievance/i }).click();
    await expect(page.getByText(/\[REDACTED_PHONE\]/).first()).toBeVisible();
    await expect(page.getByText(/\[REDACTED_AADHAAR\]/).first()).toBeVisible();

    // 7. Root-Causes, Geospatial, Evaluation & Governance pages
    for (const route of ['/root-causes', '/geospatial', '/evaluation', '/governance']) {
      await page.goto(route);
      await expect(page.locator('h1').first()).toBeVisible();
    }

    // 8. Tablet viewport (768x1024)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Executive Dashboard/i })).toBeVisible();
    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(tabletOverflow).toBe(false);

    // 9. Mobile viewport (390x844) + drawer check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: /Open navigation menu/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: /Close navigation menu/i }).click();
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(mobileOverflow).toBe(false);

    expect(consoleErrors).toEqual([]);
  });
});
