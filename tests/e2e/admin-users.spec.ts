import { expect, test, type Page } from '@playwright/test';

import { ADMIN_USERS, RESET_TOKEN, stubAdminUsers, stubAuth } from './fixtures/auth';

/** Signs in through the login modal `/usuarios` opens for an anonymous visitor. */
async function loginAtGate(page: Page) {
  const login = page.getByRole('dialog', { name: 'Iniciar sesión' });
  await login.getByLabel('Email').fill('admin@example.com');
  await login.getByLabel('Contraseña').fill('cualquiera');
  await login.getByRole('button', { name: 'Acceder' }).click();
  await expect(login).toBeHidden();
  await expect(page.getByRole('table')).toBeVisible();
}

function dialog(page: Page) {
  return page.getByRole('dialog', { name: 'Añadir usuario' });
}

test.beforeEach(async ({ page }) => {
  await stubAuth(page, { staff: true });
});

test('an administrator adds a user and gets the link to pass on; the list shows the account', async ({
  page,
}) => {
  await stubAdminUsers(page);
  await page.goto('/usuarios');
  await loginAtGate(page);

  // Two Añadir usuario buttons, above and below the list, one dialog.
  await expect(page.getByRole('button', { name: 'Añadir usuario' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Añadir usuario' }).first().click();

  const form = dialog(page);

  await expect(form).toBeVisible();
  await form.getByLabel('Email').fill('nueva@example.com');
  await form.getByRole('button', { name: 'Añadir' }).click();

  const done = page.getByRole('dialog', { name: 'Usuario creado' });

  await expect(done).toBeVisible();
  const link = done.getByRole('link', { name: new RegExp(RESET_TOKEN) });
  await expect(link).toBeVisible();
  // On the app's own address, not the backend host the API built it on.
  const origin = new URL(page.url()).origin;
  await expect(link).toHaveAttribute('href', `${origin}/restablecer-contrasena/${RESET_TOKEN}`);
  await expect(link).toHaveText(`${origin}/restablecer-contrasena/${RESET_TOKEN}`);

  // Enviar por email opens a mail to the new user with the link in the body.
  const mailto = done.getByRole('link', { name: 'Enviar por email' });

  await expect(mailto).toHaveAttribute('href', /^mailto:nueva@example\.com\?/);
  await expect(mailto).toHaveAttribute('href', new RegExp(RESET_TOKEN));

  await done.getByRole('button', { name: 'Cerrar' }).click();
  await expect(done).toBeHidden();

  // The list was refreshed: the new account sits in the API's order.
  const rows = page.getByRole('table').getByRole('row');

  await expect(rows).toHaveCount(1 + ADMIN_USERS.length + 1);
  await expect(
    page.getByRole('row', { name: /nueva@example\.com/ }).getByRole('cell', {
      name: 'nueva@example.com',
      exact: true,
    }),
  ).toBeVisible();
});

test('Cancelar closes the form, and the API refusal is quoted on it', async ({ page }) => {
  await stubAdminUsers(page, {
    // A `detail` body; DRF field errors (`{ email: [...] }`) read as the reason once the
    // transport change on the password-reset branch lands.
    createFailure: {
      status: 400,
      body: { detail: 'Ya existe un usuario con ese email.' },
    },
  });
  await page.goto('/usuarios');
  await loginAtGate(page);

  await page.getByRole('button', { name: 'Añadir usuario' }).last().click();
  await dialog(page).getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog(page)).toBeHidden();

  await page.getByRole('button', { name: 'Añadir usuario' }).first().click();
  await dialog(page).getByLabel('Email').fill('admin@example.com');
  await dialog(page).getByRole('button', { name: 'Añadir' }).click();

  await expect(dialog(page).getByRole('alert')).toHaveText('Ya existe un usuario con ese email.');

  // The list behind the modal is aria-hidden while it is open: dismiss, then check that
  // nothing was added.
  await dialog(page).getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(1 + ADMIN_USERS.length);
});

/** The row's three-dots menu, opened. */
async function openActions(page: Page, email: string) {
  await page.getByRole('button', { name: `Acciones de ${email}` }).click();

  return page.getByRole('menu');
}

test('the row menu deletes an account after confirming; the list drops it', async ({ page }) => {
  await stubAdminUsers(page);
  await page.goto('/usuarios');
  await loginAtGate(page);

  const menu = await openActions(page, 'analista@example.com');

  await expect(menu.getByRole('menuitem')).toHaveText(['Restablecer contraseña', 'Borrar cuenta']);
  await menu.getByRole('menuitem', { name: 'Borrar cuenta' }).click();

  const confirm = page.getByRole('alertdialog', {
    name: '¿Borrar la cuenta de analista@example.com?',
  });

  await expect(confirm).toBeVisible();
  // The email wraps inside the dialog: neither it nor the buttons spill past its edge.
  const edge = await confirm.boundingBox().then((box) => box!.x + box!.width);
  for (const part of [
    confirm.getByRole('heading'),
    confirm.getByRole('button', { name: 'Cancelar' }),
  ]) {
    const box = (await part.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(edge);
  }

  await confirm.getByRole('button', { name: 'Borrar' }).click();
  await expect(confirm).toBeHidden();

  await expect(page.getByRole('table').getByRole('row')).toHaveCount(1 + ADMIN_USERS.length - 1);
  await expect(page.getByRole('row', { name: /analista@example\.com/ })).toHaveCount(0);
});

test('Cancelar keeps the account, and the API refusal is quoted in the confirm dialog', async ({
  page,
}) => {
  await stubAdminUsers(page, {
    deleteFailure: { status: 400, body: { detail: 'No puedes eliminar tu propia cuenta.' } },
  });
  await page.goto('/usuarios');
  await loginAtGate(page);

  const confirm = page.getByRole('alertdialog', {
    name: '¿Borrar la cuenta de admin@example.com?',
  });
  const admin = 'admin@example.com';

  await (await openActions(page, admin)).getByRole('menuitem', { name: 'Borrar cuenta' }).click();
  await confirm.getByRole('button', { name: 'Cancelar' }).click();
  await expect(confirm).toBeHidden();
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(1 + ADMIN_USERS.length);

  await (await openActions(page, admin)).getByRole('menuitem', { name: 'Borrar cuenta' }).click();
  await confirm.getByRole('button', { name: 'Borrar' }).click();

  await expect(confirm.getByRole('alert')).toHaveText('No puedes eliminar tu propia cuenta.');
  await expect(confirm).toBeVisible();

  // The refusal keeps the dialog open; the list behind it is aria-hidden until it closes.
  await confirm.getByRole('button', { name: 'Cancelar' }).click();
  await expect(confirm).toBeHidden();
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(1 + ADMIN_USERS.length);
});

test('Restablecer contraseña is listed but disabled until the endpoint exists', async ({
  page,
}) => {
  await stubAdminUsers(page);
  await page.goto('/usuarios');
  await loginAtGate(page);

  const menu = await openActions(page, 'analista@example.com');
  const reset = menu.getByRole('menuitem', { name: 'Restablecer contraseña' });

  await expect(reset).toBeVisible();
  await expect(reset).toHaveAttribute('aria-disabled', 'true');
  await expect(menu.getByRole('menuitem', { name: 'Borrar cuenta' })).not.toHaveAttribute(
    'aria-disabled',
    'true',
  );
});

test('the footer leads to each analysis type', async ({ page }) => {
  await stubAdminUsers(page);
  await page.goto('/usuarios');
  await loginAtGate(page);

  const links = page
    .getByRole('contentinfo')
    .getByRole('navigation', { name: 'Tipos de análisis' })
    .getByRole('link');
  await expect(links).toHaveText([
    'Exposición climática',
    'Riesgo fitosanitario',
    'Riesgo productivo',
  ]);

  await links.filter({ hasText: 'Exposición climática' }).click();
  await expect(page).toHaveURL(/\/analisis\/exposicion-climatica$/);
});
