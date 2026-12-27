import { ExcelService } from './excel.service';

describe('ExcelService (placeholder)', () => {
  let service: ExcelService;

  beforeEach(() => {
    service = new ExcelService();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('parseWorkbook should return array for small blob', async () => {
    // create a minimal CSV-like file as placeholder (xlsx parsing won't work here but we just call)
    const blob = new Blob(["a,b,c"], { type: 'text/plain' });
    // convert to File for signature
    const file = new File([blob], 'test.txt');
    const res = await service.parseWorkbook(file);
    expect(Array.isArray(res)).toBeTrue();
  });

  it('lê a planilha de exemplo oferecida na tela', async () => {
    const csv = '\ufeffID;Observação;Motivo\n1001;;Produto danificado\n1002;;Destinatário ausente\nabc;;\n1004;;\n';
    const entries = await service.parseWorkbook(new File([csv], 'lista-exemplo.csv'));

    expect(entries).toEqual([
      { id: '1001', issue: 'produto-danificado' },
      { id: '1002', issue: 'destinatario-ausente' },
      { id: '1004', issue: 'nao-classificado' }
    ]);
  });
});
