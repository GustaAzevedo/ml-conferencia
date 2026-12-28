import { expect, Page, test } from '@playwright/test';

const password = process.env['MLCONF_MANAGER_PASSWORD'] ?? '';
const run = Date.now().toString(36);
const operator = { username: `e2e-${run}`, password: `only-for-${run}-tests` };

async function signIn(page: Page, username: string, secret: string) {
  await page.goto('/sign-in');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(secret);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

/** A scanner is a fast keyboard that ends with Enter. */
async function scan(page: Page, code: string) {
  await page.keyboard.type(code);
  await page.keyboard.press('Enter');
}

const result = (page: Page) => page.locator('.result');
let address = '';

test.describe.configure({ mode: 'serial' });

test.beforeAll(() => {
  if (!password) throw new Error('Set MLCONF_MANAGER_PASSWORD with the value in the .env file of the backend');
});

test('nothing opens without signing in, and a wrong password says so', async ({ page }) => {
  await page.goto('/team');
  await expect(page).toHaveURL(/sign-in/);
  await signIn(page, 'manager', 'not the password');
  await expect(page.getByRole('alert')).toHaveText('Wrong username or password.');
});

test('a manager imports a list and scans without touching the mouse', async ({ page }) => {
  await signIn(page, 'manager', password);
  await page.getByRole('link', { name: 'New check' }).click();
  await page.locator('input[type=file]').setInputFiles({
    name: 'list.csv', mimeType: 'text/csv', buffer: Buffer.from('ID;;Reason\n1001;;Damaged product\n1002;;\n1003;;\nabc;;\n1002;;\n'),
  });
  await expect(page.locator('.note', { hasText: 'Line 5 skipped: the code is not a number.' })).toBeVisible();
  await expect(page.locator('.note', { hasText: 'One repeated code was counted once.' })).toBeVisible();
  await page.getByRole('button', { name: 'Start with 3 packages' }).click();

  await expect(page.getByLabel('Scan or type a code')).toBeFocused();
  address = page.url();
  await scan(page, '1001');
  await expect(result(page)).toContainText('On the list');
  await expect(result(page)).toContainText('Damaged product');
  await scan(page, '1001');
  await expect(result(page)).toContainText('Already scanned');
  await scan(page, '9999');
  await expect(result(page)).toContainText('Not on the list');
  await expect(page.getByLabel('1 of 3 matched')).toContainText('1 extra');
  // Several in a row, faster than any answer.
  for (const code of ['1001', '9999', '1001']) await scan(page, code);
  await expect(page.locator('.side li strong')).toHaveText(['1001', '9999', '1001', '9999', '1001', '1001']);
});

test('the check survives a reload', async ({ page }) => {
  await signIn(page, 'manager', password);
  await expect(page.getByRole('heading', { name: 'Checks' })).toBeVisible();
  await page.goto(address);
  await expect(page.getByLabel('1 of 3 matched')).toBeVisible();
  await page.getByRole('button', { name: 'To scan 2' }).click();
  await expect(page.getByText('1003')).toBeVisible();
});

test('a code that was not saved is not counted, and can be sent again', async ({ page }) => {
  await signIn(page, 'manager', password);
  await expect(page.getByRole('heading', { name: 'Checks' })).toBeVisible();
  await page.goto(address);
  await expect(page.getByLabel('Scan or type a code')).toBeFocused();
  await page.route('**/scans', (route) => route.abort());
  await scan(page, '1002');
  await expect(result(page)).toContainText('Not saved');
  await expect(page.getByLabel('1 of 3 matched')).toBeVisible();
  await page.unroute('**/scans');
  await page.getByRole('button', { name: 'Send again' }).click();
  await expect(page.getByLabel('2 of 3 matched')).toBeVisible();
});

test('an operator scans, but does not finish checks or manage the team', async ({ page, browser }) => {
  await signIn(page, 'manager', password);
  await page.getByRole('link', { name: 'Team' }).click();
  await page.getByLabel('Username').fill(operator.username);
  await page.getByLabel('Password').fill(operator.password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText(`${operator.username} can sign in now`)).toBeVisible();

  const other = await browser.newContext();
  const theirs = await other.newPage();
  await signIn(theirs, operator.username, operator.password);
  await expect(theirs.getByRole('heading', { name: 'Checks' })).toBeVisible();
  await expect(theirs.getByRole('link', { name: 'New check' })).toHaveCount(0);
  await theirs.goto('/team');
  await expect(theirs).toHaveURL(/\/$/);
  await theirs.goto(address);
  await expect(theirs.getByLabel('Scan or type a code')).toBeFocused();
  await expect(theirs.getByRole('button', { name: 'Finish' })).toHaveCount(0);

  // The screen only hides it. The API is what has to refuse.
  const token = (await other.cookies()).find((cookie) => cookie.name === 'XSRF-TOKEN')!.value;
  const refused = await theirs.request.post(`/api/sessions/${address.split('/').at(-1)}/finalize`, { headers: { 'X-XSRF-TOKEN': token } });
  expect(refused.status()).toBe(403);

  await page.getByRole('button', { name: `Remove ${operator.username}` }).click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page.getByText(`${operator.username} no longer has access`)).toBeVisible();
  await scan(theirs, '1003');
  await expect(result(theirs)).toContainText('Not saved');
  await other.close();
});

test('finishing asks first and records what is missing', async ({ page }) => {
  await signIn(page, 'manager', password);
  await expect(page.getByRole('heading', { name: 'Checks' })).toBeVisible();
  await page.goto(address);
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Finish now' }).click();
  await expect(result(page)).toContainText('Finished');
  await expect(page.getByLabel('Scan or type a code')).toHaveCount(0);

  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  const text = Buffer.concat(await (await (await downloading).createReadStream()).toArray()).toString('utf8');
  expect(text).toContain('"1003";"Missing"');
  expect(text).toContain('"9999";"Extra"');
});
