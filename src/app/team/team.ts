import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { focusLater } from '../../ui/focus';
import { Icon } from '../../ui/icon';
import { Member, Role, Session } from '../account/session';
import { t } from '../shared/language';
import { problemText } from '../shared/problem';
import { Shell } from '../shared/shell';

@Component({
  selector: 'ml-team',
  imports: [FormsModule, Icon, Shell],
  template: `
    <ml-shell class="with-tools">
      <header class="head"><h1>{{ t().team.title }}</h1><button type="button" class="btn" (click)="first.focus()"><ui-icon name="plus" />{{ t().team.add }}</button></header>
      @if (problem()) { <p class="alert" role="alert"><ui-icon name="warning" />{{ problem() }}</p> }
      <div class="page">
        <section class="card" aria-labelledby="people">
          <h2 id="people" tabindex="-1">{{ t().team.people }}</h2>
          <ul>
            @for (one of members(); track one.id) {
              <li>
                @if (removing() === one.id) {
                  <p>{{ t().team.sure(one.username) }}</p>
                  <button type="button" class="btn soft" (click)="keep(one)">{{ t().team.keep }}</button>
                  <button type="button" class="btn danger" [attr.aria-disabled]="busy() || null" (click)="remove(one)">{{ t().team.remove }}</button>
                } @else {
                  <span class="avatar" aria-hidden="true">{{ one.username.slice(0, 2).toUpperCase() }}</span>
                  <p><strong>{{ one.username }}</strong><br><span class="quiet small">{{ t().roles[one.role] }}</span></p>
                  @if (one.id === session.me()?.id) { <span class="pill">{{ t().team.you }}</span> }
                  @else { <button type="button" class="icon-btn" [attr.aria-label]="t().team.removeOne(one.username)" [attr.data-id]="one.id" (click)="ask(one)"><ui-icon name="trash" /></button> }
                }
              </li>
            } @empty { @if (!problem()) { <li><span class="bone"></span></li> } }
          </ul>
          <p class="said" role="status">{{ said() }}</p>
        </section>
        <section class="card" aria-labelledby="add">
          <h2 id="add">{{ t().team.add }}</h2>
          <form (ngSubmit)="add()">
            <label class="field">{{ t().team.username }} <input #first class="input" name="username" [(ngModel)]="username" autocomplete="off" autocapitalize="off" spellcheck="false" required maxlength="40" [attr.aria-invalid]="!!usernameProblem()" aria-describedby="username-problem username-help"><small id="username-problem" class="wrong" role="alert">{{ usernameProblem() }}</small><small id="username-help">{{ t().team.usernameHelp }}</small></label>
            <label class="field">{{ t().team.password }} <input class="input" name="password" type="password" [(ngModel)]="password" autocomplete="new-password" required [attr.aria-invalid]="!!passwordProblem()" aria-describedby="password-problem password-help"><small id="password-problem" class="wrong" role="alert">{{ passwordProblem() }}</small><small id="password-help">{{ t().team.passwordHelp }}</small></label>
            <fieldset><legend>{{ t().team.role }}</legend>
              @for (option of roles; track option) {
                <button type="button" class="choice" [attr.aria-pressed]="option === role()" (click)="role.set(option)"><strong>{{ t().roles[option] }}</strong><span class="small">{{ t().team.roleAbout[option] }}</span></button>
              }</fieldset>
            @if (addProblem()) { <p class="alert" role="alert"><ui-icon name="warning" />{{ addProblem() }}</p> }
            <button class="btn large" [attr.aria-disabled]="busy() || null">{{ t().team.create }}</button>
            <p class="said" role="status">{{ added() }}</p>
          </form>
        </section>
      </div>
    </ml-shell>`,
  styles: `
    .page { display: grid; grid-template-columns: minmax(0, 1fr) 440px; gap: 24px; padding-bottom: 48px }
    .head .btn { display: none }
    section { align-self: stretch; padding: 24px }
    h2 { margin-bottom: 12px }
    .alert { margin-bottom: 16px }
    form .alert { margin-bottom: 0 }
    .wrong { color: var(--danger); font-weight: 600 }
    .wrong:empty { display: none }
    form .said { margin: 0 }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; min-height: 88px; padding: 12px 0; border-bottom: 1px solid var(--line) }
    li p { margin-right: auto; line-height: 1.375 }
    li .bone { width: 100%; height: 44px }
    .said { min-height: 20px; margin-top: 16px; color: var(--good); font-size: var(--text-sm); font-weight: 600; line-height: 20px }
    .said:empty { min-height: 0; margin: 0 }
    form, fieldset { display: grid; gap: 20px }
    fieldset { gap: 8px }
    legend { margin-bottom: 4px; padding: 0; font-size: var(--text-sm); font-weight: 600 }
    .choice { display: grid; padding: 12px 16px }
    @media (max-width: 1199px) { .page { grid-template-columns: 1fr } }
    @media (max-width: 899px) { .head { padding-right: 192px } .head .btn { display: inline-flex; position: fixed; right: 16px; bottom: 80px; z-index: 5; box-shadow: var(--shadow-3) } .page { gap: 16px } .page { padding-bottom: 152px } section { padding: 20px 16px } }`,
})
export class TeamScreen {
  private readonly http = inject(HttpClient);
  protected readonly session = inject(Session);
  private readonly later = focusLater();
  protected readonly t = t;
  protected readonly roles: Role[] = ['OPERATOR', 'MANAGER'];
  protected username = '';
  protected password = '';
  protected readonly role = signal<Role>('OPERATOR');
  protected readonly members = signal<Member[]>([]);
  protected readonly removing = signal('');
  protected readonly busy = signal(false);
  protected readonly problem = signal('');
  protected readonly said = signal('');
  /** The form is far from the list on a phone, so it has its own messages. */
  protected readonly added = signal('');
  protected readonly addProblem = signal('');
  protected readonly usernameProblem = signal('');
  protected readonly passwordProblem = signal('');

  constructor() {
    void this.run(async () => {});
  }

  protected async add() {
    this.added.set('');
    this.usernameProblem.set(/^[a-z0-9.-]{3,40}$/i.test(this.username.trim()) ? '' : t().problems.INVALID_USERNAME);
    this.passwordProblem.set(this.password.length >= 10 ? '' : t().problems.WEAK_PASSWORD);
    if (this.usernameProblem()) return this.later('[name=username]');
    if (this.passwordProblem()) return this.later('[name=password]');
    return this.run(async () => {
      const added = await firstValueFrom(this.http.post<Member>('/api/team', { username: this.username, password: this.password, role: this.role() }));
      this.username = this.password = '';
      this.added.set(t().team.added(added.username));
    }, this.addProblem);
  }

  protected ask(member: Member) {
    this.removing.set(member.id);
    this.later('li .btn.soft');
  }

  protected keep(member: Member) {
    this.removing.set('');
    this.later(`[data-id="${member.id}"]`);
  }

  protected remove(member: Member) {
    return this.run(async () => {
      await firstValueFrom(this.http.delete(`/api/team/${member.id}`));
      this.removing.set('');
      this.later('#people');
      this.said.set(t().team.removed(member.username));
    });
  }

  private async run(action: () => Promise<void>, problem = this.problem) {
    if (this.busy()) return;
    this.busy.set(true);
    problem.set('');
    this.said.set('');
    try {
      await action();
      this.members.set(await firstValueFrom(this.http.get<Member[]>('/api/team')));
    } catch (error) {
      problem.set(problemText(error));
    } finally {
      this.busy.set(false);
    }
  }
}
