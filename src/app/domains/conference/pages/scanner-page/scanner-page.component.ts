
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GridTableComponent } from '../../../../shared/components/grid-table/grid-table.component';
import { ScannerService } from '../../../../core/services/scanner.service';
import { ScanInputComponent } from '../../components/scan-input/scan-input.component';
import { StatusCardsComponent } from '../../components/status-cards/status-cards.component';
import { ConferenceStore } from '../../state/conference.store';
import { ConferenceStream } from '../../streams/conference.stream';
import { ConferenceSessionService, describeError } from '../../services/conference-session.service';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

@Component({
    selector: 'app-scanner-page',
    imports: [ScanInputComponent, StatusCardsComponent, GridTableComponent, DatePipe, MatButtonModule, MatCardModule, MatSnackBarModule, RouterLink],
    templateUrl: './scanner-page.component.html',
    styleUrls: ['./scanner-page.component.scss']
})
export class ScannerPageComponent {
  private readonly scannerService = inject(ScannerService);
  private readonly store = inject(ConferenceStore);
  private readonly stream = inject(ConferenceStream);
  private readonly session = inject(ConferenceSessionService);
  private readonly snackBar = inject(MatSnackBar);

  readonly totals = this.store.totals;
  readonly scannedRows = this.store.scannedRows;
  readonly gridColumns = ['ordem', 'id'];
  readonly isOpen = this.store.isOpen;
  readonly finalizedAt = computed(() => this.store.state().finalizedAt);
  readonly isFinalizing = signal(false);

  constructor() {
    // Sincroniza cada evento do scanner com o estado e com os fluxos derivados.
    this.scannerService.scan$
      .pipe(takeUntilDestroyed())
      .subscribe((code) => void this.register(code));
  }

  private async register(code: string) {
    try {
      const outcome = await this.session.scan(code);
      if (outcome === 'duplicate') {
        this.notify(`O ID ${code} já foi adicionado à lista`);
        return;
      }
      if (outcome === 'extra') {
        this.notify(`O ID ${code} não está na lista oficial e foi salvo como excedente`);
      }
      this.stream.emitScan(code);
    } catch (error) {
      this.notify(`O ID ${code} não foi salvo: ${describeError(error)}`, 10000);
    }
  }

  async finalize() {
    const { missing } = this.totals();
    if (!confirm(`Finalizar a conferência? ${missing} pacote(s) serão marcados como faltantes. Não dá para reabrir.`)) {
      return;
    }

    this.isFinalizing.set(true);
    try {
      await this.session.finalize();
    } catch (error) {
      this.notify(`A conferência não foi finalizada: ${describeError(error)}`, 10000);
    } finally {
      this.isFinalizing.set(false);
    }
  }

  // Entradas manuais reutilizam o serviço para manter um único fluxo de eventos.
  handleManualEntry(code: string) {
    this.scannerService.emitScan(code);
  }

  private notify(message: string, duration = 4000) {
    this.snackBar.open(message, 'Entendi', { duration });
  }
}
