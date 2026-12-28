import { Component, computed, effect, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { focusLater } from '../../ui/focus';
import { Icon, IconName } from '../../ui/icon';
import { Panel } from '../../ui/panel';
import { Session } from '../account/session';
import { Bars } from '../shared/bars';
import { t } from '../shared/language';
import { problemText } from '../shared/problem';
import { Shell } from '../shared/shell';
import { count, moment } from '../shared/time';
import { CurrentCheck, Entry } from './current-check';
import { play } from './sound';
import { download, MAX_CODE, toCsv } from './spreadsheet';

const ICONS: Record<Entry['result'], IconName> = { SENDING: 'clock', CONFIRMED: 'check', REPEATED: 'repeat', EXTRA: 'warning', FAILED: 'warning' };
const TABS = ['recent', 'remaining', 'extras'] as const;
const LISTED = 200;
const SILENT = 'mlconf.silent';
/** Milliseconds a refusal keeps the big label. */
const REFUSAL = 1500;

/** Made for someone with a scanner in one hand and a package in the other, looking from a distance. */
@Component({
  selector: 'ml-check',
  imports: [Bars, Icon, Panel, RouterLink, Shell],
  providers: [CurrentCheck],
  template: `
    <ml-shell>
      <p class="sr" role="status">{{ note() }}</p>
      @if (current.check(); as check) {
        <header class="head"><a class="icon-btn" routerLink="/" [attr.aria-label]="t().back"><ui-icon name="chevronLeft" /></a>
          <h1 tabindex="-1">{{ moment(check.createdAt) }}</h1>
          @if (open()) {
            <button type="button" class="icon-btn" [attr.aria-label]="silent() ? t().check.unmute : t().check.mute" [title]="silent() ? t().check.unmute : t().check.mute" (click)="toggleSound()"><ui-icon [name]="silent() ? 'silent' : 'sound'" /></button>
            @if (session.me()?.role === 'MANAGER') { <button type="button" class="btn soft" (click)="finishing.set(true)">{{ t().check.finish }}</button> }
          } @else { <button type="button" class="btn" (click)="save()"><ui-icon name="download" />{{ t().check.download }}</button> }
        </header>
        @if (problem()) { <p class="alert" role="alert"><ui-icon name="warning" />{{ problem() }}</p> }

        @if (open()) { <section class="card strip" [attr.aria-label]="t().check.progress(count(totals().confirmed), count(totals().expected))">
          <p class="num"><strong>{{ count(totals().confirmed) }}</strong>&ngsp;<span class="quiet">{{ t().list.of('', count(totals().expected)).trim() }} {{ t().list.matched }}</span></p>
          <div class="bar" [class.full]="!current.remaining().length"><i [style.width.%]="totals().expected ? (totals().confirmed / totals().expected) * 100 : 0"></i></div>
          <p class="num"><strong>{{ count(current.remaining().length) }}</strong>&ngsp;<span class="quiet">{{ t().check.toScan.toLowerCase() }}</span></p>
          <p class="num" [class.bad]="totals().extras"><strong>{{ count(totals().extras) }}</strong>&ngsp;<span class="quiet">{{ t().check.extras.toLowerCase() }}</span></p>
        </section> }

        <div class="desk">
          @if (open()) {
            <section class="label">
              <form (submit)="submit($event)">
                <div class="line"><label for="code">{{ t().check.field }}</label>
                <span class="status" [class.lost]="!focused()">@if (focused()) { <i></i>{{ t().check.ready }} } @else { <button type="button" (click)="focus()">{{ t().check.resume }}</button> }</span></div>
                <input #field id="code" name="code" class="num" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" [attr.maxlength]="maxCode"
                       (focus)="focused.set(true)" (blur)="focused.set(false)">
                <button class="btn large">{{ t().check.add }}</button>
              </form>
              <div class="result" role="status" aria-live="assertive" [attr.data-result]="invalid() ? 'FAILED' : last()?.result">
                @if (invalid()) { <p class="word bad"><span><ui-icon name="warning" /></span>{{ t().check.invalid }}</p> }
                @else if (last(); as one) {
                  <p class="word"><span><ui-icon [name]="icons[one.result]" /></span>{{ one.result === 'SENDING' ? t().check.sending : t().check.results[one.result] }}</p>
                  <p class="code num" [class.long]="one.code.length > 9" [class.longer]="one.code.length > 16">{{ one.code }}</p>
                  @if (one.result === 'FAILED') { <p>{{ one.problem }}</p> }
                  @else if (one.reason && one.reason !== 'UNKNOWN') { <p>{{ t().check.because(t().reasons[one.reason]) }}</p> }
                } @else { <p class="word start">{{ t().check.waiting }}</p><p>{{ t().check.waitingAbout }}</p> }
              </div>
              <ml-bars [code]="last()?.code ?? 'MLCONF'" />
            </section>
          } @else {
            <section class="label closed">
              <div class="result"><p class="word num"><span><ui-icon name="lock" /></span>{{ t().list.of(count(totals().confirmed), count(totals().expected)) }}</p>
                <p><strong>{{ current.remaining().length ? t().list.missing(count(current.remaining().length)) : t().check.finishComplete }}</strong></p>
                @if (totals().extras) { <p><strong>{{ t().list.extras(count(totals().extras)) }}</strong></p> }
                <p>{{ t().check.finished(moment(check.finalizedAt!)) }}</p></div>
              <ml-bars [code]="check.sessionId.slice(0, 12)" />
            </section>
          }

          <section class="card side">
            <div class="segmented" role="group" [attr.aria-label]="t().check.lists">
              @for (option of tabs(); track option) { <button type="button" [attr.aria-pressed]="option === tab()" (click)="chosen.set(option)">{{ name(option) }}@if (option !== 'recent') { &ngsp;<span class="num">{{ count(size(option)) }}</span> }</button> }
            </div>
            <ul tabindex="0" [attr.aria-label]="name(tab())">
              @switch (tab()) {
                @case ('recent') {
                  @for (one of current.entries(); track one.id) {
                    <li [attr.data-result]="one.result"><ui-icon [name]="icons[one.result]" /><strong class="num">{{ one.code }}</strong>
                      @if (one.result === 'FAILED') { <button type="button" class="btn soft" (click)="resend(one)">{{ t().check.again }}</button> }
                      @else { <span class="quiet">{{ one.result === 'SENDING' ? t().check.sending : t().check.results[one.result] }}</span> }</li>
                  } @empty { <li class="quiet none">{{ t().check.noRecent }}</li> }
                }
                @case ('remaining') {
                  @for (one of current.remaining().slice(0, listed); track one.packageId) { <li><strong class="num">{{ one.packageId }}</strong><span class="quiet">{{ one.issueCategory && one.issueCategory !== 'UNKNOWN' ? t().reasons[one.issueCategory] : '' }}</span></li> }
                  @empty { <li class="quiet none">{{ t().check.noRemaining }}</li> }
                  @if (current.remaining().length > listed) { <li class="quiet none">{{ t().check.more(count(current.remaining().length - listed)) }}</li> }
                }
                @case ('extras') {
                  @for (one of check.extras.slice(0, listed); track one) { <li><strong class="num">{{ one }}</strong></li> } @empty { <li class="quiet none">{{ t().check.noExtras }}</li> }
                  @if (check.extras.length > listed) { <li class="quiet none">{{ t().check.more(count(check.extras.length - listed)) }}</li> }
                }
              }
            </ul>
          </section>
        </div>
        @if (finishing()) {
          <ui-panel [heading]="t().check.finish" [closeLabel]="t().close" (closed)="leavePanel()">
            <div class="ask">
              <p class="big num">{{ t().check.progress(count(totals().confirmed), count(totals().expected)) }}</p>
              <p>{{ current.remaining().length ? t().check.finishMissing(count(current.remaining().length)) : t().check.finishComplete }}</p>
              <p class="quiet">{{ t().check.finishAbout }}</p>
              @if (problem()) { <p class="alert" role="alert"><ui-icon name="warning" />{{ problem() }}</p> }
              <button type="button" class="btn large" [attr.aria-disabled]="busy() || null" (click)="finish()">{{ t().check.finishYes }}</button>
              <button type="button" class="btn soft large" (click)="panel()?.close()">{{ t().check.keep }}</button>
            </div>
          </ui-panel>
        }
      } @else if (problem()) {
        <header class="head"><a class="icon-btn" routerLink="/" [attr.aria-label]="t().back"><ui-icon name="chevronLeft" /></a><h1>{{ t().titles.check }}</h1></header>
        <p class="alert" role="alert"><ui-icon name="warning" />{{ problem() }}</p>
      } @else { <div class="bone"></div> }
    </ml-shell>`,
  styles: `
    .head .icon-btn:first-child { margin-left: -12px }
    .bone { height: 72px; margin-top: 84px }
    .alert { margin-bottom: 16px }
    .strip { display: flex; flex: none; align-items: center; gap: 32px; min-height: 72px; padding: 12px 24px }
    .strip p { flex: none }
    .strip strong { font-size: var(--text-xl); line-height: 1.33 }
    .strip .bar { flex: 1 }
    .strip .bad, .strip .bad .quiet { color: var(--danger) }
    .desk { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 16px; flex: 1; min-height: 440px; margin-top: 16px }
    .label { display: grid; grid-template-rows: auto 1fr auto; border-radius: var(--radius-lg); background: var(--label); color: var(--ink); overflow: hidden }
    .label.closed { grid-template-rows: 1fr auto }
    .label form { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 12px; padding: 16px 32px 24px; border-bottom: 2px dashed rgb(28 26 22 / .35) }
    .line { display: flex; grid-column: 1 / -1; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px }
    .label label { font-size: var(--text-sm); font-weight: 600 }
    .status { display: inline-flex; align-items: center; gap: 8px; font-size: var(--text-sm); font-weight: 600 }
    .status i { width: 12px; height: 12px; border-radius: 50%; background: #17713a; box-shadow: 0 0 0 4px rgb(23 113 58 / .24) }
    .status button { min-height: 44px; padding: 0 12px; border: 0; border-radius: var(--radius-sm); background: #c01028; color: #fff; font-weight: 600 }
    .label input { width: 100%; height: 56px; padding: 0 16px; border: 2px solid var(--ink); border-radius: var(--radius); background: #fff; color: var(--ink); font-size: var(--text-xl); font-weight: 600 }
    .label input:focus { outline: 4px solid var(--ink); outline-offset: 2px }
    .label .btn { min-height: 56px; background: var(--ink); color: #fff }
    .label :focus-visible { outline-color: var(--ink) }
    .result { display: grid; align-content: center; gap: 8px; min-height: 240px; padding: 24px 32px; font-size: var(--text-lg) }
    .word { display: flex; align-items: center; gap: 20px; font-size: clamp(2.5rem, 4.8vw, 4.5rem); font-weight: 600; line-height: 1.05; letter-spacing: -.035em }
    .word.start { font-size: var(--text-2xl) }
    .word span { display: grid; place-content: center; flex: none; width: 72px; height: 72px; border-radius: 50%; background: var(--ink); color: #fff }
    .word ui-icon { width: 40px; height: 40px }
    [data-result=CONFIRMED] .word span { background: #17713a }
    [data-result=EXTRA] .word span, [data-result=FAILED] .word span, .word.bad span { background: #c01028 }
    .result[data-result=EXTRA], .result[data-result=FAILED] { background: #c01028; color: #fff }
    .result[data-result=EXTRA] .word span, .result[data-result=FAILED] .word span { background: #fff; color: #c01028 }
    /* From across the room: yellow goes on, black was already read, red goes aside. */
    .result[data-result=REPEATED] { background: var(--ink); color: #fff }
    .result[data-result=REPEATED] .word span { background: var(--label); color: var(--ink) }
    .code { font-size: clamp(2rem, 3.4vw, 3rem); font-weight: 600; line-height: 1.1; letter-spacing: -.04em; overflow-wrap: anywhere }
    .code.long { font-size: clamp(1.75rem, 3vw, 2.5rem) }
    .code.longer { font-size: clamp(1.25rem, 2.4vw, 2rem) }
    ml-bars { height: 72px; padding: 0 32px 24px }
    .side { display: grid; grid-template-rows: auto 1fr; padding: 16px 0 0; overflow: hidden }
    .side .segmented { margin: 0 16px 8px }
    .side .segmented button { flex: 1; padding: 0 8px }
    .side ul { min-height: 0; padding: 0 24px 16px; overflow-y: auto; scrollbar-width: thin }
    .side ul:focus-visible { outline-offset: -2px }
    .side li { display: flex; align-items: center; gap: 12px; min-height: 52px; border-bottom: 1px solid var(--line); font-size: var(--text-sm) }
    .side li strong { margin-right: auto; font-size: var(--text-md); overflow-wrap: anywhere }
    .side li.none { border: 0 }
    .side li > ui-icon { color: var(--quiet) }
    .side [data-result=CONFIRMED] > ui-icon { color: var(--good) }
    .side [data-result=EXTRA] > ui-icon, .side [data-result=FAILED] > ui-icon, .side [data-result=EXTRA] .quiet { color: var(--danger) }
    .ask { display: grid; gap: 12px }
    .ask .big { font-size: var(--text-xl); font-weight: 600; line-height: 1.33 }
    .ask .btn { margin-top: 4px }
    @media (max-width: 1199px) { .desk { grid-template-columns: minmax(0, 1fr) 320px } .strip { gap: 24px } }
    @media (max-width: 899px) {
      .head { flex-wrap: nowrap; gap: 4px; min-height: 0; padding: 12px 0 }
      .head h1 { font-size: var(--text-lg) }
      .head .btn { flex: none; padding: 0 16px; font-size: var(--text-sm) }
      .strip { display: grid; grid-template-columns: auto 1fr auto; gap: 8px 16px; padding: 12px 16px }
      .strip .bar { grid-row: 2; grid-column: 1 / -1 }
      .strip strong { font-size: var(--text-lg) }
      .strip p { font-size: var(--text-sm) }
      .strip p:nth-of-type(2) { justify-self: end }
      .desk { grid-template-columns: 1fr; grid-template-rows: max-content auto; flex: none; min-height: 0; padding-bottom: 80px }
      .label form { gap: 8px; padding: 8px 16px 16px }
      .result { min-height: 200px; padding: 20px 16px }
      .word { gap: 12px; font-size: 2.25rem }
      .code { font-size: 1.75rem }
      .word span { width: 44px; height: 44px }
      .word ui-icon { width: 24px; height: 24px }
      ml-bars { height: 48px; padding: 0 16px 16px }
      .side ul { max-height: 420px; padding: 0 16px 16px }
    }
    @media (max-width: 359px) {
      .strip { grid-template-columns: 1fr auto }
      .strip p:first-of-type { grid-column: 1 / -1 }
      .strip p:nth-of-type(2) { justify-self: start }
      .strip .bar { grid-row: 3 }
    }`,
})
export class CheckScreen {
  readonly id = input.required<string>();
  protected readonly current = inject(CurrentCheck);
  protected readonly session = inject(Session);
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly panel = viewChild(Panel);

  protected readonly t = t;
  protected readonly count = count;
  protected readonly moment = moment;
  protected readonly icons = ICONS;
  protected readonly listed = LISTED;
  protected readonly maxCode = MAX_CODE;
  protected readonly busy = signal(false);
  protected readonly problem = signal('');
  protected readonly invalid = signal(false);
  protected readonly focused = signal(false);
  protected readonly finishing = signal(false);
  protected readonly silent = signal(localStorage.getItem(SILENT) === 'yes');
  protected readonly chosen = signal<(typeof TABS)[number] | null>(null);

  protected readonly open = computed(() => this.current.check()?.status === 'OPEN');
  protected readonly totals = this.current.totals;
  /** A refusal stays in sight for a moment, even when the next package is scanned before its answer arrives. */
  private readonly refusal = signal<Entry | null>(null);
  protected readonly last = computed(() => this.refusal() ?? this.current.entries()[0]);
  /** What a screen reader needs to hear and the screen shows in another way. */
  protected readonly note = signal('');
  private readonly later = focusLater();
  protected readonly tabs = computed(() => (this.open() ? TABS : TABS.slice(1)));
  /** Before the first scan, what is left to scan says more than an empty history. */
  protected readonly tab = computed(() => {
    const chosen = this.chosen() ?? (this.current.entries().length ? 'recent' : 'remaining');
    return this.tabs().includes(chosen) ? chosen : 'remaining';
  });

  constructor() {
    effect(() => void this.load(this.id()));
    // The scanner types wherever the focus is, so it starts in the field.
    effect(() => this.field()?.nativeElement.focus({ preventScroll: true }));
  }

  protected size(tab: (typeof TABS)[number]): number {
    return tab === 'extras' ? this.totals().extras : this.current.remaining().length;
  }

  protected name(tab: (typeof TABS)[number]): string {
    return tab === 'remaining' && this.open() ? t().check.toScan : t().check[tab];
  }

  protected focus() {
    this.field()?.nativeElement.focus({ preventScroll: true });
  }

  protected submit(event: Event) {
    event.preventDefault();
    // Read and cleared by hand: a scanner types faster than the screen updates, and two codes would become one.
    const field = this.field()!.nativeElement;
    const code = field.value.trim();
    field.value = '';
    this.focus();
    if (!code) return;
    // What a barcode can carry. The API refuses the rest too.
    this.invalid.set(!/^[\x20-\x7e]+$/.test(code));
    if (this.invalid()) return this.sound('FAILED');
    void this.current.scan(code).then((entry) => this.answer(entry));
  }

  protected resend(entry: Entry) {
    void this.current.again(entry).then((one) => this.answer(one));
    this.focus();
  }

  protected toggleSound() {
    this.silent.set(!this.silent());
    localStorage.setItem(SILENT, this.silent() ? 'yes' : 'no');
    this.note.set(this.silent() ? t().check.soundsOff : t().check.soundsOn);
    this.focus();
  }

  protected leavePanel() {
    this.finishing.set(false);
    // The field leaves the screen with the end of the check.
    if (this.open()) this.focus();
    else this.later('h1');
  }

  protected async finish() {
    if (this.busy()) return;
    this.busy.set(true);
    this.problem.set('');
    try {
      await this.current.finish();
      this.note.set(t().check.finished(moment(this.current.check()!.finalizedAt!)));
      this.panel()?.close();
    } catch (error) {
      this.problem.set(problemText(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected save() {
    const check = this.current.check()!;
    const { states, stateColumn } = t().check;
    download(`mlconf-${check.createdAt.slice(0, 10)}.csv`, toCsv([
      [t().new.code, stateColumn, t().new.reason],
      ...check.items.map((item) => [item.packageId, states[item.state], item.issueCategory ? t().reasons[item.issueCategory] : '']),
      ...check.extras.map((code) => [code, states.EXTRA, '']),
    ]));
  }

  private answer(entry: Entry) {
    this.sound(entry.result);
    if (entry.result !== 'EXTRA' && entry.result !== 'FAILED') return;
    // Only a refusal takes the place of a warning that was not read yet.
    this.invalid.set(false);
    this.refusal.set(entry);
    setTimeout(() => this.refusal.update((one) => (one === entry ? null : one)), REFUSAL);
  }

  private sound(result: Entry['result']) {
    if (!this.silent() && result !== 'SENDING') play(result);
  }

  private async load(id: string) {
    try {
      await this.current.load(id);
    } catch (error) {
      this.problem.set(problemText(error));
    }
  }
}
