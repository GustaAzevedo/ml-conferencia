import { afterNextRender, DOCUMENT, ElementRef, inject, Injector } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';

/** Moves the focus to something that only exists after the screen updates, when the button in use disappears. */
export function focusLater(): (selector: string) => void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const injector = inject(Injector);
  return (selector) => void afterNextRender(() => host.querySelector<HTMLElement>(selector)?.focus(), { injector });
}

/** A new page starts at its content, unless the page already chose where to start. */
export function followPages(): void {
  const document = inject(DOCUMENT);
  const injector = inject(Injector);
  let last = '';
  inject(Router).events.subscribe((event) => {
    if (!(event instanceof NavigationEnd)) return;
    const path = event.urlAfterRedirects.split(/[?#]/)[0]!;
    if (last && path !== last) {
      afterNextRender(() => {
        const main = document.querySelector('main');
        if (!main || (document.activeElement && document.activeElement !== document.body)) return;
        main.tabIndex = -1;
        main.focus({ preventScroll: true });
      }, { injector });
    }
    last = path;
  });
}
