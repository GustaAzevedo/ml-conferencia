import { Component, computed, input } from '@angular/core';

/** Bars that change with the code, like a label. Only decoration: no scanner reads them. */
export function barsOf(code: string): { x: number; width: number }[] {
  const bars = [];
  let x = 0;
  for (const [index, letter] of [...`*${code}*`.slice(0, 24)].entries()) {
    const seed = letter.codePointAt(0)! * 7 + index;
    for (const width of [1 + (seed % 3), 1 + ((seed >> 2) % 2), 1 + ((seed >> 3) % 3)]) {
      bars.push({ x, width });
      x += width + 1 + ((seed + width) % 2);
    }
  }
  return bars;
}

@Component({
  selector: 'ml-bars',
  host: { 'aria-hidden': 'true', 'data-art': '' },
  template: `<svg [attr.viewBox]="'0 0 ' + width() + ' 40'" preserveAspectRatio="none">@for (bar of bars(); track bar.x) { <rect [attr.x]="bar.x" [attr.width]="bar.width" height="40" /> }</svg>`,
  styles: `:host { display: block; height: 48px } svg { display: block; width: 100%; height: 100%; fill: currentColor }`,
})
export class Bars {
  readonly code = input.required<string>();
  protected readonly bars = computed(() => barsOf(this.code()));
  protected readonly width = computed(() => { const last = this.bars().at(-1)!; return last.x + last.width; });
}
