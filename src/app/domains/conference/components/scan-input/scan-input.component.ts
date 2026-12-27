import { Component, EventEmitter, Input, Output } from '@angular/core';

import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
    imports: [
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule
],
    selector: 'app-scan-input',
    templateUrl: './scan-input.component.html',
    styleUrls: ['./scan-input.component.scss']
})
export class ScanInputComponent {
  // Placeholder customizável exibido no campo de entrada.
  @Input() placeholder = 'Bipe ou digite o código';

  // Bloqueia novas leituras quando não há conferência aberta.
  @Input() disabled = false;

  // Emite o código capturado localmente para que o container repasse ao fluxo do scanner.
  @Output() codeCaptured = new EventEmitter<string>();

  // Envia o valor digitado e limpa o controle para simular um bip físico.
  submitFrom(input: HTMLInputElement) {
    if (this.disabled) {
      return;
    }
    const value = input.value.trim();
    if (value) {
      this.codeCaptured.emit(value);
      input.value = '';
    }
  }
}
