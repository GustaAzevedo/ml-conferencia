import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'ml-brand',
  imports: [RouterLink],
  template: `
    <a routerLink="/"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#ffcf33" /><path d="M8 8v16M12.5 8v16M20 8v16M24 8v16" stroke="#1c1a16" stroke-width="2" /><path d="M16.25 8v16" stroke="#1c1a16" stroke-width="3" /></svg>MLConf</a>`,
  styles: `
    a { display: inline-flex; align-items: center; gap: 12px; min-height: 44px; font-size: var(--text-lg); font-weight: 700; letter-spacing: -.02em; text-decoration: none }
    svg { width: 32px; height: 32px }`,
})
export class Brand {}
