import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '../../ui/icon';
import { Session } from '../account/session';
import { Brand } from './brand';
import { LanguagePicker, t } from './language';

/** The frame of the team's screens: a side bar on a computer, a tab bar on a phone. */
@Component({
  selector: 'ml-shell',
  imports: [Brand, Icon, LanguagePicker, RouterLink, RouterLinkActive],
  template: `
    <aside>
      <ml-brand />
      <nav [attr.aria-label]="t().menu.label">
        <a routerLink="/" [class.on]="!onTeam" [attr.aria-current]="onTeam ? null : 'page'"><ui-icon name="box" />{{ t().menu.checks }}</a>
        @if (session.me()?.role === 'MANAGER') { <a routerLink="/team" routerLinkActive="on" ariaCurrentWhenActive="page"><ui-icon name="team" />{{ t().menu.team }}</a> }
      </nav>
      <div class="foot">
        @if (session.me(); as me) { <p class="who"><span class="avatar" aria-hidden="true">{{ me.username.slice(0, 2).toUpperCase() }}</span><span><strong>{{ me.username }}</strong><br><span class="quiet">{{ t().roles[me.role] }}</span></span></p> }
        <div class="tools"><ml-language /><button type="button" class="icon-btn" [attr.aria-label]="t().menu.leave" [title]="t().menu.leave" (click)="leave()"><ui-icon name="leave" /></button></div>
      </div>
    </aside>
    <main><ng-content /></main>`,
  styles: `
    :host { display: grid; grid-template-columns: 256px minmax(0, 1fr); height: 100dvh }
    aside { display: flex; flex-direction: column; gap: 16px; padding: 20px 16px 16px 24px; overflow-y: auto; scrollbar-width: none }
    ml-brand { padding: 0 8px }
    nav { display: grid; gap: 4px }
    nav a { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 12px; border-radius: var(--radius); color: var(--quiet); font-size: var(--text-sm); font-weight: 600; text-decoration: none; transition: background-color var(--fast), color var(--fast) }
    nav a:hover { background: var(--sunken) }
    nav a.on { background: var(--accent-soft); color: var(--on-accent-soft) }
    .foot { margin-top: auto; padding-top: 16px }
    .who { display: flex; align-items: center; gap: 12px; padding: 8px; font-size: var(--text-sm); line-height: 20px }
    .tools { display: flex; justify-content: space-between; align-items: center; margin-top: 4px }
    main { display: flex; flex-direction: column; min-height: 0; padding: 0 24px 24px 8px; overflow-y: auto }
    @media (max-width: 899px) {
      :host { display: block; height: auto; min-height: 100dvh }
      main { height: calc(100dvh - 64px); padding: 0 16px 16px }
      aside { display: contents }
      ml-brand, .who { display: none }
      nav { position: fixed; inset: auto 0 0; z-index: 4; grid-auto-flow: column; grid-auto-columns: 1fr; height: 64px; padding: 4px 16px; background: var(--surface); border-top: 1px solid var(--line) }
      nav a { flex-direction: column; justify-content: center; gap: 4px; font-size: var(--text-xs); line-height: 16px }
      nav a.on { background: none; color: var(--text) }
      nav a.on ui-icon { background: var(--accent-soft); border-radius: var(--radius-full); padding: 0 16px; box-sizing: content-box }
      .foot { position: absolute; top: 20px; right: 16px; padding: 0; display: none }
      :host(.with-tools) .foot { display: block }
      .tools { margin: 0 }
    }`,
})
export class Shell {
  protected readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly t = t;
  protected readonly onTeam = this.router.url.startsWith('/team');

  protected leave() {
    const home = () => void this.router.navigateByUrl('/sign-in');
    this.session.signOut().subscribe({ next: home, error: home });
  }
}
