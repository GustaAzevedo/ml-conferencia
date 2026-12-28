import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { focusLater } from '../../ui/focus';
import { Icon } from '../../ui/icon';
import { t } from '../shared/language';
import { problemText } from '../shared/problem';
import { Shell } from '../shared/shell';
import { count } from '../shared/time';
import { Checks, REASONS } from './checks';
import { download, MAX_CODE, MAX_PACKAGES, ReadList, readList, toCsv } from './spreadsheet';

const SHOWN = 8;

@Component({
  selector: 'ml-new-check',
  imports: [Icon, RouterLink, Shell],
  template: `
    <ml-shell>
      <header class="head"><a class="icon-btn" routerLink="/" [attr.aria-label]="t().back"><ui-icon name="chevronLeft" /></a><h1>{{ t().new.title }}</h1></header>
      <input #file class="sr" type="file" tabindex="-1" aria-hidden="true" accept=".xlsx,.xls,.csv" (change)="choose(file.files?.[0]); file.value = ''">
      <p class="sr" role="status">{{ about() }}</p>
      <div class="page">
        <section class="card main">
          @if (problem()) { <p class="alert" role="alert"><ui-icon name="warning" />{{ problem() }}</p> }
          @if (list(); as read) {
            <div class="file"><ui-icon name="sheet" /><p><strong>{{ name() }}</strong><br><span class="quiet small">{{ t().new.found(count(read.packages.length)) }}</span></p>
              <button type="button" class="btn soft" (click)="file.click()">{{ t().new.change }}</button></div>
            <ul class="reasons">
              @for (one of byReason(); track one.reason) { <li><span class="big num">{{ count(one.total) }}</span><span class="quiet small">{{ t().reasons[one.reason] }}</span></li> }
            </ul>
            @if (read.ignored.length) { <p class="note"><ui-icon name="warning" />{{ t().new.ignored(lines()) }}</p> }
            @if (read.repeated) { <p class="note"><ui-icon name="repeat" />{{ t().new.repeated(count(read.repeated)) }}</p> }
            <table>
              <caption class="quiet small">{{ t().new.first(shown().length) }}</caption>
              <thead><tr><th scope="col">{{ t().new.line }}</th><th scope="col">{{ t().new.code }}</th><th scope="col">{{ t().new.reason }}</th></tr></thead>
              <tbody>@for (row of shown(); track row.packageId) { <tr><td class="num quiet">{{ row.line }}</td><td class="num"><strong>{{ row.packageId }}</strong></td><td>{{ t().reasons[row.issueCategory] }}</td></tr> }</tbody>
            </table>
            <button type="button" class="btn large start" [attr.aria-disabled]="busy() || null" (click)="start(read)"><ui-icon name="scan" />{{ t().new.start(count(read.packages.length)) }}</button>
          } @else {
            <div class="drop" [class.over]="over()" data-art (dragover)="$event.preventDefault(); over.set(true)" (dragleave)="over.set(false)" (drop)="drop($event)">
              <span class="mark"><ui-icon name="upload" /></span>
              <h2>{{ t().new.drop }}</h2><p>{{ t().new.or }}</p>
              <button type="button" class="btn large" [attr.aria-disabled]="busy() || null" (click)="file.click()">{{ t().new.choose }}</button>
            </div>
          }
        </section>
        <section class="card format" aria-labelledby="format">
          <h2 id="format">{{ t().new.format }}</h2>
          <div class="sheet" aria-hidden="true">
            <i></i><i>A</i><i>B</i><i>C</i>
            <i>1</i><b>{{ t().new.code }}</b><b>{{ t().new.note }}</b><b>{{ t().new.reason }}</b>
            <i>2</i><span class="mark">1001</span><span></span><span class="mark">{{ t().reasons.DAMAGED_PRODUCT }}</span>
            <i>3</i><span class="mark">1002</span><span></span><span class="mark">{{ t().reasons.RECIPIENT_ABSENT }}</span>
          </div>
          <p class="quiet small">{{ t().new.formatAbout }}</p>
          <button type="button" class="btn soft" (click)="sample()"><ui-icon name="download" />{{ t().new.sample }}</button>
        </section>
      </div>
    </ml-shell>`,
  styles: `
    .head .icon-btn { margin-left: -12px }
    .page { display: grid; grid-template-columns: minmax(0, 1fr) 376px; gap: 24px; align-items: start; flex: 1 }
    .main { display: grid; gap: 24px; padding: 24px; min-height: 100% }
    .drop { display: grid; place-content: center; justify-items: center; gap: 8px; min-height: 400px; padding: 32px 16px; border: 2px dashed #a57b00; border-radius: var(--radius); background: var(--accent-soft); color: var(--on-accent-soft); text-align: center; transition: background-color var(--fast) }
    .drop.over { background: var(--label); color: var(--ink) }
    .drop .mark { display: grid; place-content: center; width: 72px; height: 72px; margin-bottom: 8px; border-radius: var(--radius-lg); background: var(--ink); color: var(--label) }
    .drop h2 { font-size: var(--text-xl) }
    .drop .btn { margin-top: 16px; background: var(--ink); color: #fff }
    .drop .btn:focus-visible { outline-color: var(--ink) }
    .format { display: grid; gap: 16px; padding: 24px }
    .format p { max-width: 64ch; text-wrap: pretty }
    .sheet { display: grid; grid-template-columns: 28px 64px 1fr 1.4fr; gap: 1px; padding: 1px; border-radius: 8px; background: var(--line); font-size: var(--text-xs); line-height: 16px; overflow: hidden }
    .sheet > * { padding: 8px; background: var(--surface); font-style: normal; font-weight: 600 }
    .sheet i { background: var(--sunken); color: var(--quiet); text-align: center }
    .sheet .mark { background: var(--accent-soft); color: var(--on-accent-soft) }
    .file { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px }
    .file > ui-icon { padding: 12px; border-radius: var(--radius); background: var(--accent-soft); color: var(--on-accent-soft); box-sizing: content-box }
    .file p { flex: 1; min-width: 160px; overflow-wrap: anywhere }
    .reasons { display: grid; grid-template-columns: repeat(4, 1fr); border-block: 1px solid var(--line) }
    .reasons li { display: grid; padding: 16px }
    .reasons li:not(:first-child) { border-left: 1px solid var(--line) }
    .reasons li:first-child { padding-left: 0 }
    .big { font-size: var(--text-xl); font-weight: 600; line-height: 1.33 }
    .note { display: flex; gap: 12px; font-size: var(--text-sm); line-height: 20px }
    table { width: 100%; border-collapse: collapse; font-size: var(--text-sm) }
    caption { padding-bottom: 8px; text-align: left }
    th, td { height: 44px; padding: 0 12px 0 0; border-bottom: 1px solid var(--line); text-align: left }
    th { height: 36px; color: var(--quiet); font-size: var(--text-xs); font-weight: 600 }
    th:first-child, td:first-child { width: 64px }
    .start { justify-self: start }
    @media (max-width: 1199px) { .page { grid-template-columns: 1fr } }
    @media (max-width: 899px) { .page { gap: 16px; padding-bottom: 80px } .main { padding: 16px } .drop { min-height: 320px } .reasons { grid-template-columns: 1fr 1fr } .reasons li:nth-child(3) { border-left: 0 } .reasons li:nth-child(n + 3) { border-top: 1px solid var(--line) } .start { position: sticky; bottom: 0; z-index: 1; justify-self: stretch; box-shadow: 0 0 0 16px var(--surface) } .reasons li:nth-child(3) { padding-left: 0 } }`,
})
export class NewCheck {
  private readonly api = inject(Checks);
  private readonly router = inject(Router);
  protected readonly file = viewChild.required<ElementRef<HTMLInputElement>>('file');
  private readonly later = focusLater();
  protected readonly t = t;
  protected readonly count = count;
  protected readonly over = signal(false);
  protected readonly busy = signal(false);
  protected readonly problem = signal('');
  protected readonly name = signal('');
  protected readonly list = signal<ReadList | null>(null);
  protected readonly shown = computed(() => this.list()!.packages.slice(0, SHOWN));
  protected readonly byReason = computed(() => REASONS.map((reason) => ({ reason, total: this.list()!.packages.filter((one) => one.issueCategory === reason).length })));
  protected readonly lines = computed(() => {
    const { ignored } = this.list()!;
    return ignored.length > 10 ? `${ignored.slice(0, 10).join(', ')}…` : ignored.join(', ');
  });

  /** Everything a person who can't see the screen should know before starting. */
  protected readonly about = computed(() => {
    const list = this.list();
    if (!list) return '';
    return [t().new.found(count(list.packages.length)), list.ignored.length ? t().new.ignored(this.lines()) : '', list.repeated ? t().new.repeated(count(list.repeated)) : ''].filter(Boolean).join('. ');
  });

  protected drop(event: DragEvent) {
    event.preventDefault();
    this.over.set(false);
    void this.choose(event.dataTransfer?.files[0]);
  }

  protected async choose(file?: File) {
    if (!file || this.busy()) return;
    this.busy.set(true);
    this.problem.set('');
    this.list.set(null);
    try {
      const list = await readList(file);
      if (!list.packages.length) this.problem.set(t().new.empty);
      else if (list.packages.length > MAX_PACKAGES) this.problem.set(t().new.tooMany);
      else if (list.packages.some((one) => one.packageId.length > MAX_CODE)) this.problem.set(t().new.tooLong);
      else {
        this.name.set(file.name);
        this.list.set(list);
      }
    } catch {
      this.problem.set(t().new.unreadable);
    } finally {
      this.busy.set(false);
      this.later(this.list() ? '.start' : '.drop .btn');
    }
  }

  protected async start(list: ReadList) {
    if (this.busy()) return;
    this.busy.set(true);
    this.problem.set('');
    try {
      const { sessionId } = await firstValueFrom(this.api.create());
      await firstValueFrom(this.api.import(sessionId, list.packages.map(({ packageId, issueCategory }) => ({ packageId, issueCategory }))));
      await this.router.navigate(['/checks', sessionId]);
    } catch (error) {
      this.problem.set(problemText(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected sample() {
    const { code, note, reason } = t().new;
    const { DAMAGED_PRODUCT, RECIPIENT_ABSENT, WRONG_ADDRESS } = t().reasons;
    download('mlconf.csv', toCsv([[code, note, reason], ['1001', '', DAMAGED_PRODUCT], ['1002', '', RECIPIENT_ABSENT], ['1003', '', WRONG_ADDRESS], ['1004', '', ''], ['1005', '', DAMAGED_PRODUCT]]));
  }
}
