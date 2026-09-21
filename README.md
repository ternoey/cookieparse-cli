# cookieparse-cli

A focused CLI that reads `Set-Cookie` header lines and prints a table of cookie names, values, attributes, flags, and expiry. It is written in erasable TypeScript and uses only Node built-ins.

## Quick start

Node 22 or newer is required.

```sh
npm install
node --experimental-strip-types src/cli.ts headers.txt
```

The input file can contain one `Set-Cookie` line per cookie:

```http
Set-Cookie: sid=abc123; Path=/; Secure; HttpOnly; SameSite=Lax
Set-Cookie: theme=dark; Max-Age=604800; Path=/app; Partitioned
```

Default output:

```text
+---+-------+--------+--------+------+----------------+-------------------------------+
| # | name  | value  | domain | path | expires        | flags                         |
+---+-------+--------+--------+------+----------------+-------------------------------+
| 1 | sid   | abc123 |        | /    | session        | Secure, HttpOnly, SameSite=Lax |
| 2 | theme | dark   |        | /app | max-age=604800s | Partitioned                   |
+---+-------+--------+--------+------+----------------+-------------------------------+
```

Use `-` as the input path to read from stdin. Pass `--json` to print the parsed records as JSON instead of a table.

## Options

| Flag | Description |
| --- | --- |
| `--json` | Emit an array of parsed cookie records. |
| `-h`, `--help` | Print usage and exit. |
| `-` | Read header text from stdin. |

## Output notes

- `expires` shows `session` when no expiry is present.
- `Max-Age` takes precedence over `Expires`.
- Unknown attributes and invalid values are reported on stderr by line number.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Parsed at least one header and wrote output. |
| `1` | Input could not be read or contained no headers. |
| `2` | Invalid command line usage. |

## Development

```sh
npm run check
npm test
```

Tests use the Node test runner and cover parsing, flags, expiry, table output, and argument handling.
