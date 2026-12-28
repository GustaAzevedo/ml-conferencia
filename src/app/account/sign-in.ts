import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Icon } from '../../ui/icon';
import { Belt } from '../shared/belt';
import { Brand } from '../shared/brand';
import { LanguagePicker, t } from '../shared/language';
import { problemText } from '../shared/problem';
import { Session } from './session';

@Component({
  selector: 'ml-sign-in',
  imports: [Belt, Brand, FormsModule, Icon, LanguagePicker],
  template: `
    <main>
      <header class="top"><ml-brand /><ml-language /></header>
      <div class="form">
        <h1>{{ t().account.title }}</h1>
        <form (ngSubmit)="send()">
          @if (problem()) { <p id="problem" class="alert" role="alert"><ui-icon name="warning" />{{ problem() }}</p> }
          <label class="field">{{ t().account.username }} <input class="input" name="username" autocomplete="username" autocapitalize="off" spellcheck="false" [(ngModel)]="username" required></label>
          <label class="field">{{ t().account.password }} <input class="input" name="password" type="password" autocomplete="current-password" [(ngModel)]="password" required [attr.aria-describedby]="problem() ? 'problem' : null"></label>
          <button class="btn large" [attr.aria-disabled]="busy() || null">{{ t().account.enter }}</button>
        </form>
        <p class="quiet small">{{ t().account.help }}</p>
      </div>
    </main>
    <aside><div><h2 class="display">{{ t().account.pitch }}</h2><p>{{ t().account.about }}</p></div><ml-belt /></aside>`,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-height: 100dvh }
    main { display: flex; flex-direction: column; padding: 8px 32px 32px }
    .form { display: grid; gap: 32px; width: min(100%, 400px); margin: auto }
    form { display: grid; gap: 20px }
    aside { display: grid; grid-template-rows: auto 1fr; margin: 12px; border-radius: var(--radius-lg); background: var(--label); color: var(--ink); overflow: hidden }
    aside > div { padding: 48px }
    aside p { max-width: 36ch; margin-top: 16px; font-size: var(--text-lg); text-wrap: balance }
    @media (max-width: 899px) { :host { grid-template-columns: 1fr } aside { display: none } main { padding: 8px 16px 32px } .form { margin-top: 48px } }`,
})
export class SignIn {
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  protected readonly t = t;
  protected username = '';
  protected password = '';
  protected readonly busy = signal(false);
  protected readonly problem = signal('');

  protected async send() {
    if (this.busy()) return;
    this.busy.set(true);
    this.problem.set('');
    try {
      await firstValueFrom(this.session.signIn(this.username, this.password));
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.problem.set(problemText(error));
    } finally {
      this.busy.set(false);
    }
  }
}
