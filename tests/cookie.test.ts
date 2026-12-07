import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHeaderText, parseSetCookieLine } from '../src/cookie.ts';
import { renderTable } from '../src/table.ts';
import { parseArgs } from '../src/cli.ts';

test('parses name, value, and flags', () => {
  const row = parseSetCookieLine(
    'Set-Cookie: sid=abc123; Path=/; Secure; HttpOnly; SameSite=Lax',
    1,
  );
  assert.equal(row.name, 'sid');
  assert.equal(row.value, 'abc123');
  assert.equal(row.attributes.path, '/');
  assert.equal(row.attributes.secure, true);
  assert.equal(row.attributes.httpOnly, true);
  assert.equal(row.attributes.sameSite, 'Lax');
});

test('reads max-age and computes an expiry', () => {
  const row = parseSetCookieLine('theme=dark; Max-Age=60; Partitioned', 4);
  assert.equal(row.attributes.maxAge, 60);
  assert.ok(row.expiresAt instanceof Date);
  assert.equal(row.attributes.partitioned, true);
});

test('reports invalid max-age values', () => {
  const row = parseSetCookieLine('token=x; Max-Age=soon', 2);
  assert.equal(row.attributes.maxAge, undefined);
  assert.match(row.issues.join(' '), /invalid max-age/);
});

test('skips blank lines and comments', () => {
  const rows = parseHeaderText('\n# note\nSet-Cookie: a=b\n');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, 'a');
});

test('renders flags and session expiry', () => {
  const row = parseSetCookieLine('token=x; Secure; Partitioned', 3);
  const table = renderTable([row]);
  assert.match(table, /Secure/);
  assert.match(table, /Partitioned/);
  assert.match(table, /session/);
});

test('parses json and stdin options', () => {
  assert.deepEqual(parseArgs(['--json', '-']), {
    input: '-',
    json: true,
    help: false,
  });
});

test('rejects unknown flags', () => {
  assert.throws(() => parseArgs(['--wat']), /unknown option/);
});

test('parses header-prefixed lines', () => {
  const row = parseSetCookieLine('Set-Cookie: a=b; Domain=localhost', 9);
  assert.equal(row.name, 'a');
  assert.equal(row.attributes.domain, 'localhost');
});

test('reports unknown attributes', () => {
  const row = parseSetCookieLine('a=b; Weird=1', 10);
  assert.match(row.issues.join(' '), /unknown attribute: weird/);
});
