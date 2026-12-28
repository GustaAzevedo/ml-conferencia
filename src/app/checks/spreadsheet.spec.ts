import { utils, write } from 'xlsx';
import { readList, reasonOf, toCsv } from './spreadsheet';

// The test browser has no File.arrayBuffer.
const file = (bytes: ArrayBufferLike | Uint8Array) => ({ arrayBuffer: async () => bytes }) as unknown as File;
const csv = (text: string) => file(new TextEncoder().encode(text));

describe('spreadsheet', () => {
  it('reads codes and reasons, and tells which lines were left out', async () => {
    const list = await readList(csv('\ufeffID;Observação;Motivo\n1001;;Produto danificado\n1002;;DESTINATARIO  ausente\nabc;;\n1001;;\n1004;;\n'));

    expect(list.packages).toEqual([
      { packageId: '1001', issueCategory: 'DAMAGED_PRODUCT', line: 2 },
      { packageId: '1002', issueCategory: 'RECIPIENT_ABSENT', line: 3 },
      { packageId: '1004', issueCategory: 'UNKNOWN', line: 6 },
    ]);
    expect([list.ignored, list.repeated]).toEqual([[4], 1]);
  });

  it('reads an Excel file with codes saved as numbers', async () => {
    const book = utils.book_new();
    utils.book_append_sheet(book, utils.aoa_to_sheet([['ID', '', 'Reason'], [40918273645, '', 'Wrong address']]));
    const list = await readList(file(write(book, { type: 'array', bookType: 'xlsx' })));

    expect(list.packages).toEqual([{ packageId: '40918273645', issueCategory: 'WRONG_ADDRESS', line: 2 }]);
  });

  it('reads a CSV saved by Excel in Portuguese, and keeps zeros on the left', async () => {
    const text = 'ID;;Motivo\n0012;;Endereço incorreto\n';
    const list = await readList(file(Uint8Array.from(text, (letter) => letter.charCodeAt(0))));

    expect(list.packages).toEqual([{ packageId: '0012', issueCategory: 'WRONG_ADDRESS', line: 2 }]);
  });

  it('understands reasons in both languages', () => {
    expect(['Endereço incorreto', 'wrong address', 'other', null].map(reasonOf)).toEqual(['WRONG_ADDRESS', 'WRONG_ADDRESS', 'UNKNOWN', 'UNKNOWN']);
  });

  it('never writes a cell that a spreadsheet would run', () => {
    expect(toCsv([['=1+1', 'a"b']])).toBe('\ufeff"\'=1+1";"a""b"\r\n');
  });
});
