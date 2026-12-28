import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Icon } from '../../ui/icon';
import { Session } from '../account/session';
import { t } from '../shared/language';
import { problemText } from '../shared/problem';
import { Shell } from '../shared/shell';
import { count, moment } from '../shared/time';
import { Checks, Summary } from './checks';

@Component({
  selector: 'ml-check-list',
  imports: [Icon, RouterLink, Shell],
  template: `
    <ml-shell class="with-tools">
      <header class="head"><h1>{{ t().list.title }}</h1>
        @if (manager() && all()?.length !== 0) { <a class="btn" routerLink="/checks/new"><ui-icon name="plus" />{{ t().list.new }}</a> }</header>
      @if (problem()) { <p class="alert" role="alert"><ui-icon name="warning" />{{ problem() }}</p> }
      @if (all(); as checks) {
        @if (!checks.length) {
          <div class="card empty"><ui-icon name="box" /><h2>{{ t().list.none }}</h2><p class="quiet">{{ manager() ? t().list.noneManager : t().list.noneOperator }}</p>
            @if (manager()) { <a class="btn large" routerLink="/checks/new"><ui-icon name="plus" />{{ t().list.new }}</a> }</div>
        } @else {
          <section aria-labelledby="open-title">
            <h2 id="open-title">{{ t().list.open }}</h2>
            <ul class="open">
              @for (one of open(); track one.sessionId) {
                <li><a class="card" [routerLink]="['/checks', one.sessionId]">
                  <span class="when">{{ moment(one.createdAt) }}</span>
                  @if (one.totals.expected) {
                    <span class="big num">{{ count(one.totals.confirmed) }} <small>{{ t().list.of('', count(one.totals.expected)) }}</small></span>
                    <span class="bar" [class.full]="one.totals.confirmed === one.totals.expected"><i [style.width.%]="(one.totals.confirmed / one.totals.expected) * 100"></i></span>
                    <span class="notes"><span>{{ t().list.toScan(count(one.totals.expected - one.totals.confirmed)) }}</span>@if (one.totals.extras) { <span class="bad">{{ t().list.extras(count(one.totals.extras)) }}</span> }
                      <strong>{{ t().list.continue }}<ui-icon name="chevronRight" /></strong></span>
                  } @else { <span class="quiet">{{ t().list.noList }}</span> }
                </a></li>
              } @empty { <li class="quiet none">{{ t().list.noneOpen }}</li> }
            </ul>
          </section>
          @if (closed().length) {
            <section aria-labelledby="closed-title">
              <h2 id="closed-title">{{ t().list.closed }}</h2>
              <ul class="card closed">
                @for (one of closed(); track one.sessionId) {
                  <li><a [routerLink]="['/checks', one.sessionId]">
                    <strong>{{ moment(one.finalizedAt!) }}</strong>
                    <span class="num quiet">{{ t().list.of(count(one.totals.confirmed), count(one.totals.expected)) }} {{ t().list.matched }}</span>
                    <span class="pills">
                      @if (one.totals.expected === one.totals.confirmed) { <span class="pill good"><ui-icon name="check" />{{ t().list.complete }}</span> }
                      @else { <span class="pill bad">{{ t().list.missing(count(one.totals.expected - one.totals.confirmed)) }}</span> }
                      @if (one.totals.extras) { <span class="pill">{{ t().list.extras(count(one.totals.extras)) }}</span> }
                    </span><ui-icon name="chevronRight" /></a></li>
                }
              </ul>
            </section>
          }
        }
      } @else if (!problem()) { <div class="open">@for (i of [1, 2, 3]; track i) { <div class="bone"></div> }</div> }
    </ml-shell>`,
  styles: `
    section { margin-bottom: 32px }
    h2 { margin-bottom: 12px }
    .open { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 16px }
    .open .bone { height: 200px; border-radius: var(--radius-lg) }
    .open a { display: grid; gap: 12px; height: 100%; padding: 24px; text-decoration: none; transition: box-shadow var(--fast), translate var(--fast) }
    .open a:hover { box-shadow: var(--shadow-2); translate: 0 -2px }
    .when { font-size: var(--text-sm); font-weight: 600 }
    .big { font-size: var(--text-display); font-weight: 600; line-height: 1; letter-spacing: -.035em }
    .big small { color: var(--quiet); font-size: var(--text-lg); font-weight: 400; letter-spacing: 0 }
    .notes { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; color: var(--quiet); font-size: var(--text-sm) }
    .notes strong { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; color: var(--text) }
    .bad { color: var(--danger); font-weight: 600 }
    .pill.bad { background: var(--danger-soft); color: var(--on-danger-soft) }
    .pill ui-icon { width: 16px; height: 16px }
    .closed { overflow: hidden }
    .closed li + li { border-top: 1px solid var(--line) }
    .closed a { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr) 20px; align-items: center; gap: 16px; min-height: 64px; padding: 12px 24px; font-size: var(--text-sm); text-decoration: none; transition: background-color var(--fast) }
    .closed a:hover { background: var(--sunken) }
    .pills { display: flex; flex-wrap: wrap; gap: 8px }
    .empty { flex: 1; align-content: center }
    .empty .btn { margin-top: 16px }
    .none { padding: 16px 0 }
    @media (max-width: 359px) { h1 { font-size: var(--text-md) !important } }
    @media (max-width: 899px) { .head { padding-right: 192px } .head .btn { position: fixed; right: 16px; bottom: 80px; z-index: 5; box-shadow: var(--shadow-3) } .closed a { grid-template-columns: minmax(0, 1fr) 20px; gap: 4px 12px; padding: 16px } .closed a > :not(ui-icon) { grid-column: 1 } .closed a > ui-icon { grid-area: 1 / 2 / 4 } }`,
})
export class CheckList {
  private readonly api = inject(Checks);
  private readonly session = inject(Session);
  protected readonly t = t;
  protected readonly count = count;
  protected readonly moment = moment;
  protected readonly problem = signal('');
  protected readonly all = signal<Summary[] | null>(null);
  protected readonly manager = computed(() => this.session.me()?.role === 'MANAGER');
  protected readonly open = computed(() => this.all()!.filter((one) => one.status === 'OPEN'));
  protected readonly closed = computed(() => this.all()!.filter((one) => one.status === 'FINALIZED'));

  constructor() {
    void this.load();
  }

  private async load() {
    try {
      this.all.set(await firstValueFrom(this.api.list()));
    } catch (error) {
      this.problem.set(problemText(error));
    }
  }
}
