import { expect, test } from '@playwright/test';

import { stubAuth } from './fixtures/auth';

test.beforeEach(async ({ page }) => {
  await stubAuth(page);
  await page.goto('/analisis');
  // Hydrated once the theme switch's disabled placeholder has been replaced.
  await expect(page.getByRole('button', { name: 'Cambiar tema' })).toBeEnabled();
});

test('ID y tipo de análisis names the open type and switches between them', async ({ page }) => {
  // Bare /analisis lands on Exposición climática.
  await expect(page).toHaveURL(/\/analisis\/exposicion-climatica$/);

  const section = page.getByRole('region', { name: 'ID y tipo de análisis' });
  const heading = section.getByRole('button', { name: /ID y tipo de análisis/ });

  // Closed, the heading carries the current choice.
  await expect(heading).toHaveAttribute('aria-expanded', 'false');
  await expect(heading).toContainText('Exposición climática');
  await heading.click();

  const types = section.getByRole('navigation', { name: 'Tipo de análisis' }).getByRole('link');
  await expect(types).toHaveText([
    'Exposición climática',
    'Riesgo fitosanitario',
    'Riesgo productivo',
  ]);
  await expect(types.filter({ hasText: 'Exposición climática' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  // Choosing navigates, closes the section, and the closed heading carries the choice.
  await types.filter({ hasText: 'Riesgo fitosanitario' }).click();
  await expect(page).toHaveURL(/\/analisis\/fitosanitario$/);
  await expect(heading).toHaveAttribute('aria-expanded', 'false');
  await expect(heading).toContainText('Riesgo fitosanitario');

  await heading.click();
  await types.filter({ hasText: 'Exposición climática' }).click();
  await expect(page).toHaveURL(/\/analisis\/exposicion-climatica$/);
  await expect(heading).toHaveAttribute('aria-expanded', 'false');
  await expect(heading).toContainText('Exposición climática');
});

test('the logo goes to the landing, whose cards lead to each analysis', async ({ page }) => {
  const section = page.getByRole('region', { name: 'ID y tipo de análisis' });
  await section.getByRole('button', { name: /ID y tipo de análisis/ }).click();
  await section.getByRole('link', { name: 'Riesgo fitosanitario' }).click();

  await page.getByRole('banner').getByRole('link', { name: 'Inicio' }).click();
  await expect(page).toHaveURL(/\/$/);
  const cards = page.getByRole('navigation', { name: 'Tipos de análisis' }).getByRole('link');
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText('Consulte por distrito');
  await expect(page.getByRole('textbox', { name: 'Identificador de análisis' })).toBeVisible();

  await cards.filter({ hasText: 'Riesgo fitosanitario' }).click();
  await expect(page).toHaveURL(/\/analisis\/fitosanitario/);
});

test('closed, ID y tipo de análisis carries the identifier before the type', async ({ page }) => {
  const section = page.getByRole('region', { name: 'ID y tipo de análisis' });
  const heading = section.getByRole('button', { name: /ID y tipo de análisis/ });

  await heading.click();
  await section.getByRole('textbox', { name: 'Identificador de análisis' }).fill('123456ABC');
  await heading.click();

  await expect(heading).toHaveAttribute('aria-expanded', 'false');
  await expect(heading).toContainText('123456ABC - Exposición climática');
});

test('the identifier caption masks the border in the section colour, light and dark', async ({
  page,
}) => {
  const section = page.getByRole('region', { name: 'ID y tipo de análisis' });
  await section.getByRole('button', { name: /ID y tipo de análisis/ }).click();
  const caption = section.getByText('Identificador de análisis', { exact: true }).locator('..');
  const background = (locator: typeof section) =>
    locator.evaluate((element) => getComputedStyle(element).backgroundColor);

  const sectionColour = () => background(section);

  // The section fades its colour in on a theme change, so poll until both settle.
  await expect.poll(async () => background(caption)).toBe(await sectionColour());
  await page.getByRole('button', { name: 'Cambiar tema' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect.poll(async () => (await background(caption)) === (await sectionColour())).toBe(true);
});

test('the heading closes an open section again', async ({ page }) => {
  const heading = page
    .getByRole('region', { name: 'ID y tipo de análisis' })
    .getByRole('button', { name: /ID y tipo de análisis/ });

  await heading.click();
  await expect(heading).toHaveAttribute('aria-expanded', 'true');
  await heading.click();
  await expect(heading).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('navigation', { name: 'Tipo de análisis' })).toHaveCount(0);
});

test('Riesgo productivo asks for the login first, and signing in goes on to it', async ({
  page,
}) => {
  const section = page.getByRole('region', { name: 'ID y tipo de análisis' });
  const heading = section.getByRole('button', { name: /ID y tipo de análisis/ });
  const productivo = section.getByRole('link', { name: 'Riesgo productivo' });
  const login = page.getByRole('dialog', { name: 'Iniciar sesión' });

  // Signed out: the card opens the login modal and the page stays where it was.
  await heading.click();
  await productivo.click();
  await expect(login).toBeVisible();
  await expect(page).toHaveURL(/\/analisis\/exposicion-climatica$/);

  // Closing the modal forgets the way: the user button opens a plain login.
  await page.keyboard.press('Escape');
  await expect(login).toBeHidden();
  await productivo.click();
  await expect(login).toBeVisible();

  // Signing in goes on to productivo.
  await login.getByLabel('Email').fill('analista@example.com');
  await login.getByLabel('Contraseña').fill('cualquiera');
  await login.getByRole('button', { name: 'Acceder' }).click();
  await expect(login).toBeHidden();
  await expect(page).toHaveURL(/\/analisis\/productivo$/);
});
