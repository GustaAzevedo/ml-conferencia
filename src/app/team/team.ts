import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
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
        <div class="side">
        <section class="card" aria-labelledby="people">
          <h2 id="people">{{ t().team.people }}</h2>
          <ul>
            @for (one of members(); track one.id) {
              <li>
                @if (removing() === one.id) {
                  <p>{{ t().team.sure(one.username) }}</p>
                  <button type="button" class="btn soft" (click)="removing.set('')">{{ t().team.keep }}</button>
                  <button type="button" class="btn danger" [disabled]="busy()" (click)="remove(one)">{{ t().team.remove }}</button>
                } @else {
                  <span class="avatar" aria-hidden="true">{{ one.username.slice(0, 2).toUpperCase() }}</span>
                  <p><strong>{{ one.username }}</strong><br><span class="quiet small">{{ t().roles[one.role] }}</span></p>
                  @if (one.id === session.me()?.id) { <span class="pill">{{ t().team.you }}</span> }
                  @else { <button type="button" class="icon-btn" [attr.aria-label]="t().team.removeOne(one.username)" (click)="removing.set(one.id)"><ui-icon name="trash" /></button> }
                }
              </li>
            } @empty { @if (!problem()) { <li><span class="bone"></span></li> } }
          </ul>
          <p class="said" role="status">{{ said() }}</p>
        </section>
        <section class="card" aria-labelledby="roles">
          <h2 id="roles">{{ t().team.roles }}</h2>
          <dl>@for (option of roles; track option) { <div><dt><ui-icon [name]="option === 'MANAGER' ? 'box' : 'scan'" />{{ t().roles[option] }}</dt><dd class="quiet small">{{ t().team.roleMore[option] }}</dd></div> }</dl>
        </section>
        </div>
        <section class="card" aria-labelledby="add">
          <h2 id="add">{{ t().team.add }}</h2>
          <form (ngSubmit)="add()">
            <label class="field">{{ t().team.username }} <input #first class="input" name="username" [(ngModel)]="username" autocomplete="off" autocapitalize="off" spellcheck="false" required maxlength="40"><small>{{ t().team.usernameHelp }}</small></label>
            <label class="field">{{ t().team.password }} <input class="input" name="password" type="password" [(ngModel)]="password" autocomplete="new-password" required><small>{{ t().team.passwordHelp }}</small></label>
            <fieldset><legend>{{ t().team.role }}</legend>
              @for (option of roles; track option) {
                <button type="button" class="choice" [attr.aria-pressed]="option === role()" (click)="role.set(option)"><strong>{{ t().roles[option] }}</strong><span class="small">{{ t().team.roleAbout[option] }}</span></button>
              }</fieldset>
            <button class="btn large" [disabled]="busy()">{{ t().team.create }}</button>
          </form>
        </section>
      </div>
    </ml-shell>`,
  styles: `
    .page { display: grid; grid-template-columns: minmax(0, 1fr) 440px; gap: 24px; align-items: start; padding-bottom: 48px }
    .side { display: grid; gap: 24px }
    .head .btn { display: none }
    section { padding: 24px }
    h2 { margin-bottom: 12px }
    .alert { margin-bottom: 16px }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; min-height: 76px; padding: 12px 0; border-bottom: 1px solid var(--line) }
    li p { margin-right: auto; line-height: 1.375 }
    li .bone { width: 100%; height: 44px }
    .said { min-height: 20px; margin-top: 16px; color: var(--good); font-size: var(--text-sm); font-weight: 600; line-height: 20px }
    form, fieldset { display: grid; gap: 20px }
    fieldset { gap: 8px }
    legend { margin-bottom: 4px; padding: 0; font-size: var(--text-sm); font-weight: 600 }
    dl { display: grid; gap: 20px }
    dt { display: flex; align-items: center; gap: 12px; font-weight: 600 }
    dd { margin: 4px 0 0 32px }
    .choice { display: grid; padding: 12px 16px }
    @media (max-width: 1199px) { .page { grid-template-columns: 1fr } }
    @media (max-width: 899px) { .head { padding-right: 192px } .head .btn { display: inline-flex; position: fixed; right: 16px; bottom: 80px; z-index: 5; box-shadow: var(--shadow-3) } .page, .side { gap: 16px } .page { padding-bottom: 152px } section { padding: 20px 16px } }`,
})
export class TeamScreen {
  private readonly http = inject(HttpClient);
  protected readonly session = inject(Session);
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

  constructor() {
    void this.run(async () => {});
  }

  protected add() {
    return this.run(async () => {
      const added = await firstValueFrom(this.http.post<Member>('/api/team', { username: this.username, password: this.password, role: this.role() }));
      this.username = this.password = '';
      this.said.set(t().team.added(added.username));
    });
  }

  protected remove(member: Member) {
    return this.run(async () => {
      await firstValueFrom(this.http.delete(`/api/team/${member.id}`));
      this.removing.set('');
      this.said.set(t().team.removed(member.username));
    });
  }

  private async run(action: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.problem.set('');
    this.said.set('');
    try {
      await action();
      this.members.set(await firstValueFrom(this.http.get<Member[]>('/api/team')));
    } catch (error) {
      this.problem.set(problemText(error));
    } finally {
      this.busy.set(false);
    }
  }
}
