import type { CookieRecord } from './cookie.ts';

function flags(row: CookieRecord): string {
  const values: string[] = [];
  if (row.attributes.secure) values.push('Secure');
  if (row.attributes.httpOnly) values.push('HttpOnly');
  if (row.attributes.sameSite) values.push(`SameSite=${row.attributes.sameSite}`);
  if (row.attributes.partitioned) values.push('Partitioned');
  if (row.attributes.priority) values.push(`Priority=${row.attributes.priority}`);
  return values.length > 0 ? values.join(', ') : '-';
}

function expiry(row: CookieRecord): string {
  if (row.attributes.maxAge !== undefined) return `max-age=${row.attributes.maxAge}s`;
  if (row.expiresAt) return row.expiresAt.toISOString();
  return 'session';
}

function fit(value: string, width: number): string {
  if (value.length > width) return `${value.slice(0, Math.max(0, width - 3))}...`;
  return value.padEnd(width, ' ');
}

export function renderTable(rows: CookieRecord[]): string {
  if (rows.length === 0) return 'No cookies found.';
  const headers = ['#', 'name', 'value', 'domain', 'path', 'expires', 'flags'];
  const body = rows.map((row) => [
    String(row.line),
    row.name || '-',
    row.value || '-',
    row.attributes.domain ?? '-',
    row.attributes.path ?? '-',
    expiry(row),
    flags(row),
  ]);
  const widths = headers.map((header, column) =>
    Math.max(header.length, ...body.map((cells) => cells[column].length)),
  );
  const divider = `+${widths.map((width) => '-'.repeat(width + 2)).join('+')}+`;
  const format = (cells: string[]) =>
    `| ${cells.map((cell, index) => fit(cell, widths[index])).join(' | ')} |`;
  return [divider, format(headers), divider, ...body.map(format), divider].join('\n');
}
