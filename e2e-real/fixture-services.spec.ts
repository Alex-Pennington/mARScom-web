// Disposable pair with the Station repository's tests/fixtures/test-services/plans/services
// and --afmars-own-address pointing to an empty, mode 000 file owned by a non-root user.
// No key files, identity edits, settings changes or sends.
import { expect, test } from '@playwright/test';
import { fkey, open, screenKey, words } from './core';
import { observe, read } from './replies';

// Register only with the named fixture. A wrong core mode must fail before any writes.
if (process.env.GALE_FIXTURE_SERVICES === '1') {
  test.beforeAll(() => { expect(process.env.GALE_REAL_MODE).toBe('pair'); });
  type Service = { service: string; display_name: string; worked: boolean; key_published?: boolean;
    own_error?: string; identity_found: boolean; listen_only: boolean };

  test('MAIN distinguishes an unreadable identity from a missing identity', async ({ page }) => {
    const answer = observe(page)();
    await page.goto('/');
    const list = (await answer('services_list')).services as Service[];
    const unreadable = list.filter(x => x.worked && x.own_error);
    expect(unreadable.map(x => x.service)).toEqual(['afmars']);
    expect(unreadable[0]).toMatchObject({ identity_found: false, listen_only: true });
    expect(list.some(x => x.worked && !x.identity_found && x.listen_only && !x.own_error)).toBe(true);
    await expect(page.getByTestId('own-error')).toHaveText(words('own-error', {
      name: unreadable[0].display_name, error: unreadable[0].own_error!,
    }));
  });

  test('SETTINGS names only worked services with the published-key notice', async ({ page }) => {
    const answer = observe(page)();
    await open(page);
    const list = (await answer('services_list')).services as Service[];
    const published = list.filter(x => x.worked && x.key_published);
    expect(published.map(x => x.service)).toEqual(['ars']);
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('SETTINGS'));
    await expect(page.getByTestId('screen-id')).toHaveText('SETTINGS');
    await expect(page.getByTestId('services-published-key')).toHaveText(words('services-published-key', {
      services: published.map(x => x.display_name).join(', '),
    }));
  });

  test('COMPOSE shows every worked service log read-only while the recipient is blank', async ({ page }) => {
    const checkpoint = observe(page);
    await open(page);
    const services = ((await read('services_list')).services as Service[]).filter(x => x.worked);
    expect(services).toHaveLength(3);
    const opened = checkpoint();
    await page.keyboard.press(fkey('compose'));
    await expect(page.getByTestId('screen-id')).toHaveText('MSG-COMPOSE');
    const panels = page.getByTestId('reference-log');
    await expect(panels).toHaveCount(services.length);
    for (const [i, service] of services.entries()) {
      const reply = await opened('word_feed', { service: service.service, limit: 30 });
      expect(reply).toMatchObject({ service: service.service, available: false, transmissions: [] });
      const panel = panels.nth(i);
      await expect(panel).toHaveAttribute('data-service', service.service);
      await expect(panel).toHaveAttribute('aria-readonly', 'true');
      await expect(panel.getByTestId('reference-log-title')).toHaveText(words('reference-log-title', { name: service.display_name }));
      await expect(panel.getByTestId('reference-log-why')).toHaveText(words('reference-log-unavailable', { why: String(reply.why) }));
    }
  });
}
