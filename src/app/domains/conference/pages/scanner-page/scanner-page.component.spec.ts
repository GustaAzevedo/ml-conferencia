import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { ScannerPageComponent } from './scanner-page.component';
import { ScannerService } from '../../../../core/services/scanner.service';
import { ConferenceStore } from '../../state/conference.store';
import { ConferenceStream } from '../../streams/conference.stream';
import { ConferenceSessionService } from '../../services/conference-session.service';
import { provideRouter } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

class MockScannerService {
  private readonly subject = new Subject<string>();
  readonly scan$ = this.subject.asObservable();
  emitScan = jasmine.createSpy('emitScan');

  emitirHardware(code: string) {
    this.subject.next(code);
  }
}

class MockConferenceStore {
  totals = signal({ ok: 0, missing: 0, extra: 0 });
  scannedRows = signal([] as Array<{ ordem: number; id: string }>);
  isOpen = signal(true);
  state = signal({ finalizedAt: null });
}

class MockConferenceSession {
  scan = jasmine.createSpy('scan').and.resolveTo('confirmed');
  finalize = jasmine.createSpy('finalize').and.resolveTo();
}

class MockConferenceStream {
  emitScan = jasmine.createSpy('emitScan');
}

describe('ScannerPageComponent', () => {
  let component: ScannerPageComponent;
  let fixture: ComponentFixture<ScannerPageComponent>;
  let scannerService: MockScannerService;
  let session: MockConferenceSession;
  let stream: MockConferenceStream;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ScannerPageComponent, NoopAnimationsModule],
      providers: [
        { provide: ScannerService, useClass: MockScannerService },
        { provide: ConferenceStore, useClass: MockConferenceStore },
        { provide: ConferenceStream, useClass: MockConferenceStream },
        { provide: ConferenceSessionService, useClass: MockConferenceSession },
        provideRouter([])
      ]
    })
      .overrideProvider(MatSnackBar, { useValue: jasmine.createSpyObj('MatSnackBar', ['open']) })
      .compileComponents();

    fixture = TestBed.createComponent(ScannerPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    scannerService = TestBed.inject(ScannerService) as unknown as MockScannerService;
    session = TestBed.inject(ConferenceSessionService) as unknown as MockConferenceSession;
    stream = TestBed.inject(ConferenceStream) as unknown as MockConferenceStream;
    snackBar = TestBed.inject(MatSnackBar) as jasmine.SpyObj<MatSnackBar>;

  });

  // Entrada manual deve delegar para o serviço e manter fonte única de eventos.
  it('deve encaminhar entradas manuais para o ScannerService', () => {
    component.handleManualEntry('ZX9');

    expect(scannerService.emitScan).toHaveBeenCalledOnceWith('ZX9');
  });

  // Fluxo principal: ID novo é salvo no backend e propagado para integrações.
  it('deve propagar leituras aceitas para o ConferenceStream', async () => {
    scannerService.emitirHardware('ABC123');
    await fixture.whenStable();

    expect(session.scan).toHaveBeenCalledOnceWith('ABC123');
    expect(stream.emitScan).toHaveBeenCalledOnceWith('ABC123');
    expect(snackBar.open).not.toHaveBeenCalled();
  });

  // Regra de negócio: IDs duplicados exibem aviso e não disparam efeitos.
  it('deve exibir snackbar e bloquear leituras duplicadas', async () => {
    session.scan.and.resolveTo('duplicate');

    scannerService.emitirHardware('XYZ999');
    await fixture.whenStable();

    expect(stream.emitScan).not.toHaveBeenCalled();
    expect(snackBar.open).toHaveBeenCalledOnceWith('O ID XYZ999 já foi adicionado à lista', 'Entendi', { duration: 4000 });
  });

  // O operador precisa saber qual código bipar de novo.
  it('deve avisar quando a leitura não foi salva', async () => {
    session.scan.and.rejectWith(new HttpErrorResponse({ status: 0 }));

    scannerService.emitirHardware('777');
    await fixture.whenStable();

    expect(stream.emitScan).not.toHaveBeenCalled();
    expect(snackBar.open.calls.mostRecent().args[0]).toContain('O ID 777 não foi salvo: o servidor não respondeu');
  });

  it('só finaliza depois da confirmação', async () => {
    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    await component.finalize();
    expect(session.finalize).not.toHaveBeenCalled();

    confirmSpy.and.returnValue(true);
    await component.finalize();
    expect(session.finalize).toHaveBeenCalledTimes(1);
  });
});
