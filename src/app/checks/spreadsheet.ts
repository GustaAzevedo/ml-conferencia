import { Expected, Reason } from './checks';

export const MAX_PACKAGES = 10_000;
export const MAX_CODE = 80;

export interface ReadList {
  packages: (Expected & { line: number })[];
  /** Lines with something in column A that isn't a code. */
  ignored: number[];
  repeated: number;
}

const REASONS: Record<string, Reason> = {
  'produto danificado': 'DAMAGED_PRODUCT', 'damaged product': 'DAMAGED_PRODUCT',
  'destinatario ausente': 'RECIPIENT_ABSENT', 'recipient absent': 'RECIPIENT_ABSENT',
  'endereco incorreto': 'WRONG_ADDRESS', 'wrong address': 'WRONG_ADDRESS',
};

/** People type the reasons, so accents, capitals and extra spaces don't matter. */
export function reasonOf(value: unknown): Reason {
  const text = String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
  return REASONS[text] ?? 'UNKNOWN';
}

/** .xlsx starts like a zip and .xls like an old Office file. Anything else is text. */
function isExcel([first, second]: Uint8Array): boolean {
  return (first === 0x50 && second === 0x4b) || (first === 0xd0 && second === 0xcf);
}

/** Excel in Portuguese saves CSV in an older encoding, which would break the accents of the reasons. */
function textOf(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** Reads the first sheet: titles on the first line, codes in column A and reasons in column C. */
export async function readList(file: File): Promise<ReadList> {
  // The reader is large, so it only comes when someone chooses a file.
  const { read, utils } = await import('xlsx');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const book = isExcel(bytes) ? read(bytes, { type: 'array' }) : read(textOf(bytes), { type: 'string', raw: true });
  const sheet = book.Sheets[book.SheetNames[0] ?? ''];
  const rows = sheet ? utils.sheet_to_json<{ code: unknown; reason: unknown; __rowNum__: number }>(sheet, { header: ['code', 'note', 'reason'], range: 1, blankrows: false, defval: null }) : [];
  const list: ReadList = { packages: [], ignored: [], repeated: 0 };
  const seen = new Set<string>();
  for (const row of rows) {
    const code = String(row.code ?? '').trim();
    const line = row.__rowNum__ + 1;
    if (!/^\d+$/.test(code)) {
      if (code) list.ignored.push(line);
    } else if (seen.has(code)) {
      list.repeated++;
    } else {
      seen.add(code);
      list.packages.push({ packageId: code, issueCategory: reasonOf(row.reason), line });
    }
  }
  return list;
}

/** A spreadsheet runs a cell that starts like a formula, so those get an apostrophe. */
export function toCsv(rows: string[][]): string {
  const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;
  return `\ufeff${rows.map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`;
}

export function download(name: string, text: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
