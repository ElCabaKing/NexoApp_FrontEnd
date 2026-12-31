// End to end against the real backend. Needs Docker, the built backend next to
// this repository and an installed Edge or Chrome.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { report, review } from './checks.mjs';
import { ADMIN, ORIGIN, startStack } from './stack.mjs';

const MEMBER = {
  email: 'bo.prueba.con.un.correo.bastante.largo@example.test',
  name: 'Bo Prueba',
  password: 'e2e-member-password',
};

const consoleErrors = [];
const step = (text) => console.log(`ok - ${text}`);

/** Failed requests the app provokes on purpose and handles. */
const expected = [
  { status: 401, path: '/api/auth/refresh' }, // no session yet, or after logout
  { status: 409, path: '/api/auth/refresh' }, // two tabs refreshing at once
  { status: 400, path: '/api/auth/invitation-info' }, // a used link
  { status: 409, path: '/api/auth/accept-invitation' }, // outdated terms
  // while the admin keeps the site closed
  { status: 503, path: '/api/auth/refresh' },
  { status: 503, path: '/api/auth/login' },
  { status: 503, path: '/api/notifications' },
  { status: 503, path: '/api/stats' },
  { status: 503, path: '/api/tycoon/badges' },
];

async function newPage(browser, options = {}) {
  const context = await browser.newContext({ baseURL: ORIGIN, locale: 'es', ...options });
  const page = await context.newPage();
  watch(page);
  return { context, page };
}

function watch(page) {
  page.setDefaultTimeout(10_000);
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const { url } = message.location();
    const known = expected.some(
      ({ status, path }) => url.endsWith(path) && message.text().includes(String(status)),
    );
    if (!known) consoleErrors.push(`${message.text()} ${url}`);
  });
}

const button = (page, name) => page.getByRole('button', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true });

async function login(page, { email, password }) {
  await page.getByLabel('Correo').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await button(page, 'Entrar').click();
}

async function flow(browser, stack) {
  const admin = await newPage(browser);
  const a = admin.page;
  await a.goto('/');
  await heading(a, 'NexoApp').waitFor();
  await button(a, 'Entrar').waitFor();
  await review(a, '01-login');
  await login(a, ADMIN);
  await a.getByText('Todavía no se ha unido nadie.').waitFor();
  await review(a, '02-home-empty');
  step('admin login');

  await link(a, 'Administrar').click();
  await a.getByText('Todavía no has invitado a nadie.').waitFor();
  await link(a, 'Correo').click();
  await a.locator('iframe[title="Vista previa del correo"]').waitFor();
  await a
    .frameLocator('iframe[title="Vista previa del correo"]')
    .getByRole('heading', { name: 'Ya tienes un lugar en el grupo' })
    .waitFor();
  await review(a, '02b-email-default');
  await a.getByLabel('Asunto').fill('Texto editado E2E para {{appName}}');
  const html =
    '<div style="background:#ffb8d4;padding:24px"><h1>Editado E2E</h1>' +
    '<p><a href="{{inviteUrl}}">Crear mi cuenta</a></p></div>';
  await a.getByLabel('Contenido HTML').fill(html);
  await a.getByLabel('Texto plano').fill('Cuerpo editado E2E\n{{inviteUrl}}\n');
  const frame = a.frameLocator('iframe[title="Vista previa del correo"]');
  await frame.getByRole('heading', { name: 'Editado E2E' }).waitFor();
  const background = await frame
    .locator('div')
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  assert.equal(background, 'rgb(255, 184, 212)', 'the CSP must let inline email styles render');
  await review(a, '03-email-unsaved');
  await link(a, 'Inicio').click();
  await review(a, '04-unsaved-dialog');
  await button(a, 'Seguir editando').click();
  await button(a, 'Guardar plantilla').click();
  await a.getByText('Plantilla guardada.').waitFor();
  await button(a, 'Enviarme una prueba').click();
  await a.getByText(`Enviamos una prueba a ${ADMIN.email}.`).waitFor();
  step('template edited, previewed in the sandbox, saved and tested');

  await link(a, 'Invitaciones').click();
  await a.getByLabel('Correo de la persona').fill(MEMBER.email);
  await button(a, 'Enviar invitación').click();
  await a.getByText(`Invitación enviada a ${MEMBER.email}.`).waitFor();
  await review(a, '05-invitations');
  await button(a, 'Revocar').click();
  await review(a, '06-revoke-dialog');
  await button(a, 'Cancelar').click();

  const mail = stack.log.split(`Email to ${MEMBER.email}: `)[1];
  assert.match(mail, /^Texto editado E2E para NexoApp/);
  assert.match(mail, /Cuerpo editado E2E/);
  const inviteUrl = /http:\/\/localhost:\d+\/invite#token=[\w-]+/.exec(mail)[0];
  step('invitation sent with the edited text, without a restart');

  const member = await newPage(browser);
  const m = member.page;
  await m.goto('/terms');
  await heading(m, 'Términos y condiciones').waitFor();
  await review(m, '06b-terms');
  await m.goto(inviteUrl);
  await m.getByText(MEMBER.email).waitFor();
  assert.equal(new URL(m.url()).hash, '', 'the token must leave the address bar');
  await review(m, '07-invite');
  await m.getByLabel('Tu nombre').fill(MEMBER.name);
  await m.getByLabel('Contraseña').fill(MEMBER.password);
  await m.getByRole('checkbox').check();
  // The terms changed after this copy of the app was installed.
  await m.evaluate(() => navigator.serviceWorker.ready);
  await m.route(
    '**/api/auth/accept-invitation',
    (route) => route.fulfill({ status: 409, json: { code: 'TERMS_OUTDATED' } }),
    { times: 1 },
  );
  await button(m, 'Crear mi cuenta').click();
  await button(m, 'Cargar la nueva versión').waitFor();
  await review(m, '07b-terms-outdated');
  const page = m.waitForResponse((r) => new URL(r.url()).pathname === '/invite');
  await button(m, 'Cargar la nueva versión').click();
  assert.equal((await page).fromServiceWorker(), false, 'the new version must not be cached');
  await m.getByText(MEMBER.email).waitFor();
  assert.equal(new URL(m.url()).hash, '', 'the token must leave the address bar again');
  await m.getByLabel('Tu nombre').fill(MEMBER.name);
  await m.getByLabel('Contraseña').fill(MEMBER.password);
  await m.getByRole('checkbox').check();
  await button(m, 'Crear mi cuenta').click();
  await heading(m, '1 integrante').waitFor();
  step('changed terms load the new version; invitation accepted in a fresh context');

  assert.equal(await link(m, 'Administrar').count(), 0);
  await m.goto('/admin/invitations');
  await heading(m, 'Sin acceso').waitFor();
  await review(m, '08-no-access');
  const session = await (await member.context.request.post('/api/auth/refresh')).json();
  const refused = await member.context.request.get('/api/admin/invitations', {
    headers: { Authorization: `Bearer ${session.accessToken}` },
  });
  assert.equal(refused.status(), 403);
  step('member has no admin section, /admin is refused, and the API answers 403');

  await link(a, 'Inicio').click();
  await heading(a, '1 integrante').waitFor();
  await a.getByText(MEMBER.name, { exact: true }).waitFor();
  await review(a, '11-home-admin');
  await m.goto('/');
  await heading(m, '1 integrante').waitFor();
  assert.equal(await m.getByText(MEMBER.email).count(), 0, 'members do not see emails');
  await review(m, '13-home-member');
  step('whoever accepts belongs to the app at once');

  await playTycoon(m, stack);
  await useGroupFeatures(m, stack);
  await m.goto('/');
  await heading(m, '1 integrante').waitFor();

  await m.reload();
  await heading(m, '1 integrante').waitFor();
  stack.faults.refreshDelayMs = 1500;
  const sent = m.waitForRequest('**/api/auth/refresh');
  await m.reload();
  await sent;
  await m.waitForTimeout(500);
  stack.faults.refreshDelayMs = 0;
  await m.reload();
  await heading(m, '1 integrante').waitFor();
  step('reloading while the session is being refreshed does not lose it');

  const second = await member.context.newPage();
  watch(second);
  await second.goto('/');
  await Promise.all([m.reload(), second.reload()]);
  await Promise.all([m, second].map((page) => heading(page, '1 integrante').waitFor()));
  // The router keeps scroll positions there; no token may join them.
  const stored = await m.evaluate(() =>
    JSON.stringify([{ ...localStorage }, { ...sessionStorage }]),
  );
  assert.doesNotMatch(stored, /eyJ|accessToken/, 'the token must not be in web storage');
  await second.close();
  step('reload, also of two tabs at once, keeps the session');

  await checkPwa(member.context, m);

  await button(m, 'Salir').click();
  await button(m, 'Entrar').waitFor();
  await m.reload();
  await button(m, 'Entrar').waitFor();
  await m.goto(inviteUrl);
  await m.getByText('La invitación no es válida, ya se usó o venció.', { exact: false }).waitFor();
  await review(m, '14-invite-invalid');
  step('logout ends the session; a used link is explained');
}

/** Loads the game again; unlike a reload, it does not count towards the limit of refreshes. */
async function revisitTycoon(m) {
  await link(m, 'Inicio').click();
  await heading(m, 'Próximo plan').waitFor();
  await link(m, 'Nexo Tycoon').click();
  await m.getByRole('heading', { name: 'Mejoras permanentes' }).waitFor();
}

async function playTycoon(m, stack) {
  await link(m, 'Nexo Tycoon').click();
  await m.getByText('Personaje seguro').waitFor();
  await review(m, '20-tycoon-start');
  await button(m, 'Abrir gratis').click();
  const dialog = m.getByRole('dialog');
  await dialog.getByText('Nuevo en tu colección.', { exact: false }).waitFor();
  await review(m, '21-tycoon-reveal');
  await dialog.getByRole('button', { name: 'Seguir' }).click();
  await m.getByText('1 de 10 casillas').waitFor();
  // The price depends on the character that came out.
  const paid = m.getByRole('button', { name: /^Abrir por/ });
  assert.ok(await paid.isDisabled(), 'no coins, no paid box');
  const player = `(SELECT id FROM "User" WHERE email = '${MEMBER.email}')`;
  const sent = m.waitForResponse((answer) => answer.url().endsWith('/tycoon/taps') && answer.ok());
  for (let i = 0; i < 3; i++) await m.getByRole('button', { name: /^Acelerar/ }).click();
  await m.getByText('11 h 56 min').waitFor();
  await sent;
  await review(m, '24-tycoon-tap');
  await m.reload();
  await m.getByText('11 h 56 min').waitFor();
  stack.sql(
    `UPDATE "TycoonPlayer" SET "freeBoxAt" = now() AT TIME ZONE 'utc' + interval '115 seconds'`,
  );
  await revisitTycoon(m);
  for (let i = 0; i < 2; i++) await m.getByRole('button', { name: /^Acelerar/ }).click();
  await m.getByText('Tu caja gratis está lista').waitFor();
  stack.sql(
    `UPDATE "TycoonPlayer" SET "freeBoxAt" = now() AT TIME ZONE 'utc' + interval '12 hours'`,
  );
  step('tycoon: taps shorten the wait for the box');
  await m.getByRole('button', { name: /^Cobrar/ }).click();
  await m.getByText(/^Cobraste \d+ monedas\.$/).waitFor();
  await m.reload();
  await m.getByText('1 de 10 casillas').waitFor();
  step('tycoon: first box, a character that earns, and the game survives a reload');

  stack.sql(`UPDATE "TycoonPlayer" SET coins = 7654321, "doubleItems" = 1, "hoursItems" = 2;
    INSERT INTO "TycoonUnit" (id, "userId", character, variant)
    SELECT gen_random_uuid(), ${player}, c, v FROM (VALUES ('GOYO','LUCKY'), ('PACMIN','INFINITE'),
      ('LEINIUS','GALACTIC'), ('EMAFAKE','GEM'), ('GHOST','GOLD'), ('BRYESTER','NORMAL'), ('XX','NORMAL'),
      ('GOYO','NORMAL')) AS x(c, v);
    INSERT INTO "TycoonDiscovery" SELECT DISTINCT "userId", character, variant FROM "TycoonUnit"
    ON CONFLICT DO NOTHING`);
  await revisitTycoon(m);
  await m.getByText('9 de 10 casillas').waitFor();
  await button(m, 'Usar Doble ingreso').click();
  await m.getByText(/x2, quedan/).waitFor();
  await button(m, 'Mejorar Casillas por 400.000').click();
  await m.getByText('9 de 11 casillas').waitFor();
  await m.getByRole('button', { name: /^GOYO Afortunado/ }).click();
  await review(m, '22-tycoon-lair');
  await m.getByRole('button', { name: /^Vender por/ }).click();
  await review(m, '23-tycoon-sell');
  await m.getByRole('dialog').getByRole('button', { name: 'Vender' }).click();
  await m.getByText(/^Vendiste a GOYO Afortunado/).waitFor();
  await m.getByText('8 de 11 casillas').waitFor();
  step('tycoon: items, upgrades and sales');

  await button(m, 'Venta automática: apagada').click();
  await dialog.getByRole('radio', { name: /^Elegir/ }).check();
  await dialog.getByRole('checkbox', { name: 'GHOST Dorado' }).check();
  await review(m, '25-tycoon-auto-sell');
  await dialog.getByRole('radio', { name: /^Vender repetidos/ }).check();
  await button(m, 'Guardar').click();
  await button(m, 'Venta automática: repetidos').waitFor();
  await m.reload();
  await button(m, 'Venta automática: repetidos').waitFor();
  await button(m, 'Abrir 10 por 120.000').click();
  await dialog.getByRole('heading', { name: /^Abriste \d+ cajas?$/ }).waitFor();
  await review(m, '26-tycoon-batch');
  await dialog.getByRole('button', { name: 'Seguir' }).click();
  // Room for them, whatever came out of the first ten.
  stack.sql(`UPDATE "TycoonPlayer" SET "slotsLevel" = 10`);
  await revisitTycoon(m);
  await button(m, 'Abrir 100 por 1.200.000').click();
  await dialog.getByRole('heading', { name: /^Abriste \d+ cajas?$/ }).waitFor();
  await review(m, '27-tycoon-hundred');
  await dialog.getByRole('button', { name: 'Seguir' }).click();
  step('tycoon: automatic sale, ten and a hundred boxes at once');

  stack.sql(`UPDATE "TycoonPlayer" SET "doubleItems" = 6, "hoursItems" = 6`);
  await revisitTycoon(m);
  await button(m, 'Usar Doble ingreso').click();
  await dialog.getByRole('spinbutton').fill('4');
  await dialog.getByText('Suma 1 h de ingresos dobles.').waitFor();
  await review(m, '28-tycoon-use-items');
  await dialog.getByRole('button', { name: 'Usar 4' }).click();
  await m.getByText('Ingresos dobles activados.').waitFor();
  await button(m, 'Usar 2 horas al instante').click();
  await dialog.getByRole('button', { name: 'Todos' }).click();
  await dialog.getByRole('button', { name: 'Usar 6' }).click();
  await m.getByText(/^Recibiste [\d.]+ monedas\.$/).waitFor();
  step('tycoon: several items at once');
}

async function useGroupFeatures(m, stack) {
  const me = `(SELECT id FROM "User" WHERE email = '${MEMBER.email}')`;
  // Friends who already did things: one plan, a poll with votes and an expense.
  stack.sql(`INSERT INTO "User" (id, email, "displayName", "passwordHash") VALUES
      ('00000000-0000-4000-8000-000000000001', 'ecl@example.test', 'ECL', 'x'),
      ('00000000-0000-4000-8000-000000000002', 'ghost@example.test', 'GHOST', 'x');
    INSERT INTO "Event" VALUES ('00000000-0000-4000-8000-000000000003', 'Parrillada en la terraza',
      'Casa de LEINIUS', now() AT TIME ZONE 'utc' + interval '3 days', now(), '00000000-0000-4000-8000-000000000001');
    INSERT INTO "Attendance" SELECT '00000000-0000-4000-8000-000000000003', id FROM "User" WHERE email LIKE '%o%' AND role = 'MEMBER' AND id <> ${me};
    INSERT INTO "Expense" VALUES ('00000000-0000-4000-8000-000000000004', 'Pizza del viernes', 3825,
      now(), '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002');
    INSERT INTO "ExpenseShare" VALUES
      ('00000000-0000-4000-8000-000000000004', ${me}, 1913),
      ('00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000002', 1912);
    INSERT INTO "Notification" (id, "userId", "actorId", kind, subject, "createdAt") VALUES
      (gen_random_uuid(), ${me}, '00000000-0000-4000-8000-000000000002', 'EXPENSE', 'Pizza del viernes', now() AT TIME ZONE 'utc'),
      (gen_random_uuid(), ${me}, '00000000-0000-4000-8000-000000000001', 'EVENT', 'Parrillada en la terraza', now() AT TIME ZONE 'utc')`);

  await link(m, 'Planes').click();
  await button(m, 'Voy a Parrillada en la terraza').click();
  await m.getByText('Bo Prueba', { exact: false }).nth(1).waitFor();
  await button(m, 'Crear plan').click();
  await m.getByLabel('Nombre').fill('Noche de juegos');
  await m.getByLabel('Fecha y hora').fill('2090-05-01T20:00');
  await m.getByLabel('Lugar').fill('Casa de GHOST');
  await review(m, '30-plan-form');
  await m.getByRole('dialog').getByRole('button', { name: 'Crear plan' }).click();
  await m.getByText('Plan creado.').waitFor();
  await button(m, 'Crear votación').click();
  await m.getByLabel('Pregunta').fill('¿Qué playa elegimos?');
  await m.getByLabel('Opción 1').fill('Montañita');
  await m.getByLabel('Opción 2').fill('Ayampe');
  await m.getByRole('dialog').getByRole('button', { name: 'Crear votación' }).click();
  await m.getByText('Votación creada.').waitFor();
  await m.getByRole('button', { name: /^Ayampe/ }).click();
  await m.getByText('1 voto.', { exact: false }).waitFor();
  await review(m, '31-plans');
  await m.reload();
  await m.getByRole('button', { name: /^Ayampe/, pressed: true }).waitFor();
  step('plans: answer, create, vote, and all of it survives a reload');

  await link(m, 'Gastos').click();
  await m.getByRole('heading', { name: /^Debes/ }).waitFor();
  await button(m, 'Agregar gasto').click();
  const form = m.getByRole('dialog');
  await form.getByLabel('¿En qué se gastó?').fill('Carbón y carne');
  await form.getByLabel('Monto en dólares').fill('12,50');
  await review(m, '32-expense-form');
  await form.getByRole('button', { name: 'Agregar gasto' }).click();
  await m.getByText('Gasto agregado.').waitFor();
  await review(m, '33-expenses');
  await button(m, 'Saldar con GHOST').click();
  await button(m, 'Ya está pagado').click();
  await m.getByText('Deuda saldada.').waitFor();
  await button(m, 'Anular el pago de Bo Prueba a GHOST').waitFor();
  step('expenses: add, split and settle');

  await link(m, 'Grupo').click();
  await heading(m, 'Quién pone el dinero').waitFor();
  await review(m, '34-group');
  await button(m, 'Notificaciones, 2 sin leer').click();
  await m.getByText('agregó el gasto', { exact: false }).waitFor();
  await review(m, '35-notifications');
  await m.getByRole('link', { name: /^ECL creó el plan/ }).click();
  await heading(m, 'Planes').waitFor();
  await button(m, 'Notificaciones').waitFor();
  await link(m, 'Inicio').click();
  await heading(m, 'Próximo plan').waitFor();
  await heading(m, '3 integrantes').waitFor();
  await review(m, '36-home');
  await link(m, 'Nexo Tycoon').click();
  await m.getByRole('list', { name: 'Ranking' }).getByText('Bo Prueba').waitFor();
  await review(m, '37-ranking');
  // Ghost has every version of GHOST, ECL five of its own, and the member the 48.
  stack.sql(`INSERT INTO "TycoonPlayer" ("userId", "settledAt", "collectedAt", "freeBoxAt")
      SELECT id, now(), now(), now() FROM "User" WHERE email IN ('ecl@example.test', 'ghost@example.test');
    INSERT INTO "TycoonDiscovery" ("userId", character, variant)
      SELECT u.id, c, v FROM "User" u,
        unnest(ARRAY['ECL','XX','BRYESTER','GHOST','EMAFAKE','LEINIUS','PACMIN','GOYO']) c,
        unnest(ARRAY['NORMAL','GOLD','GEM','GALACTIC','INFINITE','LUCKY']) v
      WHERE u.id = ${me} OR (u.email = 'ghost@example.test' AND c = 'GHOST')
        OR (u.email = 'ecl@example.test' AND c = 'ECL' AND v <> 'LUCKY')
      ON CONFLICT DO NOTHING;
    UPDATE "TycoonPlayer" SET "completedAt" = now() WHERE "userId" = ${me}`);
  await revisitTycoon(m);
  await m.getByRole('list', { name: 'Salón de la Fama' }).getByText('Bo Prueba').waitFor();
  await m.getByRole('list', { name: 'Ranking' }).getByText('Maestro de GHOST').waitFor();
  await review(m, '38-legend');
  await button(m, 'Elegir marco').click();
  await m.getByRole('radio', { name: 'Maestro de GOYO' }).check();
  await review(m, '39-badge-dialog');
  await button(m, 'Guardar').click();
  await m.getByText('Marco cambiado.').waitFor();
  await link(m, 'Inicio').click();
  await m.getByText('Maestro de GOYO').waitFor();
  await review(m, '40-home-badges');
  step('group numbers, notifications, home and ranking');
  await assaultLair(m, stack);
  await climbTower(m, stack);
  stack.sql(
    `UPDATE "User" SET active = false WHERE email IN ('ecl@example.test', 'ghost@example.test')`,
  );
}

async function assaultLair(m, stack) {
  stack.sql(`INSERT INTO "TycoonDiscovery" ("userId", character, variant)
      SELECT u.id, c, 'GOLD' FROM "User" u, unnest(ARRAY['ECL','XX','GHOST','GOYO']) c
      WHERE u.email IN ('ecl@example.test', 'ghost@example.test') ON CONFLICT DO NOTHING;
    INSERT INTO "AssaultDefense" SELECT id, ARRAY['GHOST','XX','ECL'] FROM "User"
      WHERE email IN ('ecl@example.test', 'ghost@example.test')`);
  await link(m, 'Nexo Tycoon').click();
  await link(m, 'Asalto').click();
  await button(m, 'Elegir defensa').waitFor();
  assert.ok(await button(m, 'Atacar a GHOST').isDisabled(), 'no defence, no attack');
  await review(m, '50-assault-start');
  const dialog = m.getByRole('dialog');
  const choose = async (...team) => {
    for (const name of team) {
      await dialog.getByRole('button', { name: new RegExp(`^${name} `) }).click();
    }
  };
  await button(m, 'Elegir defensa').click();
  await choose('LEINIUS', 'PACMIN', 'GOYO');
  await review(m, '51-assault-defense');
  await button(m, 'Guardar defensa').click();
  await m.getByText('Defensa guardada.').waitFor();
  await button(m, 'Atacar a GHOST').click();
  await choose('EMAFAKE', 'BRYESTER', 'GOYO');
  await review(m, '52-assault-attack');
  await dialog.getByRole('button', { name: 'Atacar', exact: true }).click();
  await dialog.getByRole('heading', { name: 'Bo Prueba contra GHOST' }).waitFor();
  await dialog.getByText(/^(EMAFAKE|GHOST) de /).waitFor();
  await review(m, '53-assault-fight');
  await button(m, 'Ver el resultado').click();
  await m.getByText('¡Ganaste el asalto!').waitFor();
  await review(m, '54-assault-result');
  await button(m, 'Cerrar').click();
  await m.getByText('Vencido hoy').waitFor();
  // Last week's champion, and an attack received.
  stack.sql(`INSERT INTO "AssaultBattle" SELECT gen_random_uuid(), "defenderId", "attackerId",
      "createdAt" - interval '7 days', won, replay FROM "AssaultBattle"`);
  await m.reload();
  await m.getByText('Te quedan 2 de 3 ataques.', { exact: false }).waitFor();
  await m.getByRole('list', { name: 'Ranking de la semana' }).getByText('Campeón').waitFor();
  await review(m, '55-assault');
  await button(m, 'Ver el combate de GHOST contra Bo Prueba').click();
  await dialog.getByRole('heading', { name: 'GHOST contra Bo Prueba' }).waitFor();
  await button(m, 'Cerrar').click();
  step('assault: defence, attack, replay, ranking and champion');
}

async function climbTower(m, stack) {
  await link(m, 'Torre').click();
  await heading(m, 'La Torre Oscura').waitFor();
  await review(m, '60-tower');
  await button(m, 'Empezar la subida').click();
  const dialog = m.getByRole('dialog');
  for (const name of ['BRYESTER', 'GHOST', 'PACMIN']) {
    await dialog.getByRole('button', { name: new RegExp(`^${name} `) }).click();
  }
  await review(m, '61-tower-company');
  await button(m, 'Entrar en la torre').click();
  await heading(m, 'Piso 1 de 10').waitFor();
  await review(m, '62-tower-paths');
  await m
    .getByRole('button', { name: /^Combate/ })
    .first()
    .click();
  await m.getByRole('button', { name: /^Atacar: / }).click();
  await button(m, 'Cubrirse').click();
  await review(m, '63-tower-fight');
  // The run is still there after closing the app.
  await m.reload();
  await button(m, 'Seguir la subida').click();
  await m.getByRole('region', { name: 'Combate' }).waitFor();
  const loot = heading(m, 'Elige una reliquia');
  for (let i = 0; i < 40 && !(await loot.isVisible()); i++) {
    await m.getByRole('button', { name: /^Atacar: / }).click();
  }
  await loot.waitFor();
  await review(m, '64-tower-loot');
  await m.getByRole('list', { name: 'Elige una reliquia' }).getByRole('button').first().click();
  await heading(m, 'Piso 2 de 10').waitFor();
  await button(m, 'Rendirse').click();
  await dialog.getByRole('button', { name: 'Rendirse' }).click();
  await m
    .getByRole('list', { name: 'Ranking de la semana' })
    .getByText('Superó 1 de 10 pisos')
    .waitFor();
  step('tower: company, fight, reload, relic and giving up, scored by the server');

  stack.sql(`UPDATE "TowerRun" SET won = true, floor = 10, score = 2950`);
  await m.reload();
  await m.getByRole('heading', { name: /^Venciste: / }).waitFor();
  await review(m, '65-tower-upgrade');
  await m
    .getByRole('region', { name: /^Venciste: / })
    .getByRole('button')
    .first()
    .click();
  await heading(m, 'Tus mejoras del mes').waitFor();
  await review(m, '66-tower-upgraded');
  step('tower: an upgrade for the month after the boss');
}

async function checkPwa(context, page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await heading(page, '1 integrante').waitFor();
  assert.ok(await page.evaluate(() => navigator.serviceWorker.controller !== null));
  const api = page.waitForResponse('**/api/members');
  await page.reload();
  assert.equal((await api).fromServiceWorker(), false, '/api must not go through the worker');
  const cached = await page.evaluate(async () => {
    const names = await caches.keys();
    const requests = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
    return requests.flat().map((request) => new URL(request.url).pathname);
  });
  assert.ok(cached.length > 0);
  assert.deepEqual(
    cached.filter((path) => path.startsWith('/api')),
    [],
  );
  const tab = await context.newPage();
  const answer = await tab.goto('/api/health');
  assert.match(answer.headers()['content-type'], /json/, '/api must not fall back to the app');
  await tab.close();
  const devtools = await context.newCDPSession(page);
  const { installabilityErrors } = await devtools.send('Page.getInstallabilityErrors');
  // A private context is the only reason a browser may give here.
  assert.deepEqual(
    installabilityErrors.map((error) => error.errorId).filter((id) => id !== 'in-incognito'),
    [],
  );
  step('service worker leaves /api alone; installable');
}

async function closing(browser) {
  // Their own addresses: the visits so far count towards the limits per minute.
  const from = (ip) => ({ extraHTTPHeaders: { 'X-Forwarded-For': ip } });
  const { page: a, context: adminContext } = await newPage(browser, from('10.0.0.1'));
  const { page: m, context: memberContext } = await newPage(browser, from('10.0.0.2'));
  const gone = (page) => heading(page, 'La página ya no está disponible').waitFor();
  await a.goto('/login');
  await login(a, ADMIN);
  await link(a, 'Administrar').click();
  await link(a, 'Página').click();
  await m.goto('/login');
  await login(m, MEMBER);
  await link(m, 'Grupo').waitFor();

  await button(a, 'Deshabilitar la página').click();
  await review(a, '90-close-dialog');
  await button(a, 'Deshabilitar').click();
  await a.getByText('Deshabilitaste la página.').waitFor();
  await review(a, '91-site-closed-admin');

  // Whatever the member does next brings the news, without reloading.
  await link(m, 'Grupo').click();
  await gone(m);
  await review(m, '92-site-closed');
  for (const path of ['/', '/tycoon', '/terms', '/admin/site']) {
    await m.goto(path);
    await gone(m);
  }
  await m.goto('/login');
  await login(m, MEMBER);
  await gone(m);
  step('closing the site leaves members with the sad GOYO');

  await button(a, 'Salir').click();
  await login(a, ADMIN);
  await link(a, 'Administrar').click();
  await link(a, 'Página').click();
  await button(a, 'Habilitar la página').click();
  await a.getByText('Habilitaste la página.').waitFor();
  await m.goto('/');
  await link(m, 'Grupo').waitFor();
  step('the admin gets back in and opens it; the member is still signed in');
  await adminContext.close();
  await memberContext.close();
}

async function launch() {
  for (const channel of ['msedge', 'chrome']) {
    try {
      return await chromium.launch({ channel });
    } catch {
      // Not installed: try the next one.
    }
  }
  throw new Error('Edge or Chrome is required');
}

const stack = await startStack();
let browser;
try {
  browser = await launch();
  await flow(browser, stack);
  await closing(browser);
  assert.deepEqual(consoleErrors, [], 'console errors');
  step('no unexpected console errors');
  report();
} catch (error) {
  for (const context of browser?.contexts() ?? []) {
    for (const page of context.pages()) console.error('Open page:', page.url());
  }
  console.error('Console errors:', consoleErrors);
  throw error;
} finally {
  await browser?.close();
  await stack.stop();
}
