import { Component, inject } from '@angular/core';

import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { ConferenceSessionService } from './domains/conference/services/conference-session.service';
import { MatButtonModule } from '@angular/material/button';

@Component({
    selector: 'app-root',
    imports: [RouterOutlet, RouterLink, RouterLinkActive, MatToolbarModule, MatButtonModule],
    templateUrl: './app.component.html',
    styleUrl: './app.component.scss'
})
export class AppComponent {
  // Título exibido no shell para branding e acessibilidade.
  title = 'MLConf';
  readonly session = inject(ConferenceSessionService);

  // Mapa de navegação que alimenta os links exibidos no menu do shell.
  readonly navLinks = [
    { label: 'Dashboard', path: '/' },
    { label: 'Importação', path: '/importacao' },
    { label: 'Scanner', path: '/scanner' }
  ];
}
