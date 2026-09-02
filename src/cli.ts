import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parseHeaderText } from './cookie.ts';
import { renderTable } from './table.ts';

export interface CliOptions {
  input: string;
  json: boolean;
  help: boolean;
}

const USAGE = `Usage: cookieparse [options] <headers.txt>

Parse Set-Cookie header lines into a table.

Options:
  --json       print parsed records as JSON
  -h, --help   show this help

Use - as the input path to read from stdin.`;

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { input: '', json: false, help: false };
  for (const arg of argv) {
    if (arg === '--json') {
      options.json = true;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg.startsWith('-') && arg !== '-') {
      throw new Error(`unknown option: ${arg}`);
    } else if (options.input) {
      throw new Error(`unexpected argument: ${arg}`);
    } else {
      options.input = arg;
    }
  }
  return options;
}

export async function run(argv: string[]): Promise<number> {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error((error as Error).message);
    console.error(USAGE);
    return 2;
  }
  if (options.help) {
    console.log(USAGE);
    return 0;
  }
  if (!options.input) {
    console.error('missing input file');
    console.error(USAGE);
    return 2;
  }
  let text: string;
  try {
    text = options.input === '-' ? await readFile(0, 'utf8') : await readFile(options.input, 'utf8');
  } catch (error) {
    console.error(`cannot read ${options.input}: ${(error as Error).message}`);
    return 1;
  }
  const rows = parseHeaderText(text);
  if (rows.length === 0) {
    console.error('no Set-Cookie headers found');
    return 1;
  }
  if (options.json) {
    console.log(JSON.stringify(rows, null, 2));
  } else {
    console.log(renderTable(rows));
  }
  for (const row of rows) {
    for (const issue of row.issues) {
      console.error(`line ${row.line}: ${issue}`);
    }
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
