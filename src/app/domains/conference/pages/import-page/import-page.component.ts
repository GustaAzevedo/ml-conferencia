
import { Component, inject, signal } from '@angular/core';
import { GridTableComponent } from '../../../../shared/components/grid-table/grid-table.component';
import { ExcelService } from '../../../../core/services/excel.service';
import { ImportPanelComponent } from '../../components/import-panel/import-panel.component';
import { StatusCardsComponent } from '../../components/status-cards/status-cards.component';
import { ConferenceStore } from '../../state/conference.store';
import { ConferenceStream } from '../../streams/conference.stream';
import { ConferenceSessionService, describeError } from '../../services/conference-session.service';
import { MatCardModule } from '@angular/material/card';

@Component({
    selector: 'app-import-page',
    imports: [ImportPanelComponent, GridTableComponent, StatusCardsComponent, MatCardModule],
    templateUrl: './import-page.component.html',
    styleUrls: ['./import-page.component.scss']
})
export class ImportPageComponent {
  private readonly excelService = inject(ExcelService);
  private readonly store = inject(ConferenceStore);
  private readonly stream = inject(ConferenceStream);
  private readonly session = inject(ConferenceSessionService);

  // Signals que controlam feedback visual durante importações demoradas.
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  // Dados derivados expostos pelo store.
  readonly totals = this.store.totals;
  readonly officialRows = this.store.officialRows;

  // Colunas da grid definidas uma vez para manter o template simples.
  readonly gridColumns = ['ordem', 'id', 'motivo'];

  // Define classes condicionais para a grid de prévia oficial.
  readonly rowClassByStatus = (row: { estado?: string }) =>
    row.estado === 'OK'
      ? 'ml-row-ok'
      : row.estado === 'MISSING'
        ? 'ml-row-missing'
        : undefined;

  // Trata o arquivo emitido pelo painel de importação.
  async handleFileSelected(file: File) {
    if (
      this.store.isOpen() &&
      !confirm('Há uma conferência em andamento. Importar outra lista começa uma nova. Deseja continuar?')
    ) {
      return;
    }

    this.errorMessage.set(null);
    this.notice.set(null);
    this.isLoading.set(true);
    try {
      const entries = await this.readFile(file);
      if (!entries) {
        return;
      }
      const repeated = await this.session.start(entries);
      this.stream.emitImport(entries);
      if (repeated > 0) {
        this.notice.set(`IDs repetidos ignorados na planilha: ${repeated}.`);
      }
    } catch (error) {
      this.errorMessage.set(`A lista não foi salva: ${describeError(error)}`);
    } finally {
      this.isLoading.set(false);
    }
  }

  private async readFile(file: File) {
    try {
      const entries = await this.excelService.parseWorkbook(file);
      if (entries.length > 0) {
        return entries;
      }
      this.errorMessage.set('Nenhum ID numérico encontrado na coluna A, a partir da linha 2.');
    } catch {
      this.errorMessage.set('Não foi possível ler o arquivo informado.');
    }
    return null;
  }
}
