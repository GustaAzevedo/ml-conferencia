import { afterNextRender, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { Icon } from './icon';

/**
 * Details over the page: from the side on a computer, from the bottom on a phone.
 * The native dialog keeps the focus inside, closes with Esc and gives the focus back.
 */
@Component({
  selector: 'ui-panel',
  imports: [Icon],
  template: `
    <dialog #dialog aria-labelledby="panel-title" (close)="closed.emit()" (click)="outside($event)">
      <div class="sheet">
        <header>
          <h2 id="panel-title" tabindex="-1" autofocus>{{ heading() }}</h2>
          <button type="button" class="icon-btn" [attr.aria-label]="closeLabel()" (click)="close()"><ui-icon name="close" /></button>
        </header>
        <ng-content />
      </div>
    </dialog>`,
  styles: `
    dialog { position: fixed; inset: 0 0 0 auto; width: min(100%, 440px); max-width: none; height: 100dvh; max-height: none; margin: 0; padding: 12px; border: 0; background: none; color: inherit; overflow: hidden }
    dialog::backdrop { background: rgb(8 16 28 / .4) }
    .sheet { height: 100%; scroll-padding-bottom: 100px; padding: 12px 24px 24px; overflow-y: auto; overscroll-behavior: contain; border-radius: var(--radius-lg); background: var(--surface); box-shadow: var(--shadow-3) }
    header { position: sticky; top: -12px; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 0 -12px 12px 0; padding-block: 8px; background: var(--surface) }
    @media (prefers-reduced-motion: no-preference) {
      dialog[open] .sheet { animation: arrive var(--slow) var(--ease) }
      dialog[open]::backdrop { animation: fade var(--slow) }
      @keyframes arrive { from { translate: 48px 0; opacity: 0 } }
      @keyframes fade { from { opacity: 0 } }
    }
    @media (max-width: 640px) {
      dialog { inset: auto 0 0; width: 100%; height: auto; max-height: 92dvh; padding: 0; display: none }
      dialog[open] { display: flex }
      .sheet { width: 100%; height: auto; padding: 12px 20px 24px; border-radius: var(--radius-lg) var(--radius-lg) 0 0 }
      @media (prefers-reduced-motion: no-preference) { @keyframes arrive { from { translate: 0 64px; opacity: 0 } } }
    }`,
})
export class Panel {
  readonly heading = input.required<string>();
  readonly closeLabel = input.required<string>();
  readonly closed = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal?.());
  }

  close() {
    this.dialog().nativeElement.close();
  }

  /** The dialog itself is only the space around the sheet. */
  protected outside(event: MouseEvent) {
    if (event.target === this.dialog().nativeElement) this.close();
  }
}
