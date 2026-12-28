import { Component } from '@angular/core';
import { Bars } from './bars';

const BOXES = [
  { code: '40918273', size: 232 }, { code: '40918274', size: 304 }, { code: '40918275', size: 192 }, { code: '40918276', size: 272 },
];

/** Packages on a conveyor belt, only to look at. */
@Component({
  selector: 'ml-belt',
  imports: [Bars],
  host: { 'aria-hidden': 'true', 'data-art': '' },
  template: `
    <div class="row">@for (box of boxes; track box.code) { <div class="box" [style.width.px]="box.size" [style.height.px]="box.size * .8"><span><ml-bars [code]="box.code" />{{ box.code }}</span></div> }</div>
    <div class="belt"></div>`,
  styles: `
    :host { display: grid; align-content: end; overflow: hidden }
    .row { display: flex; align-items: end; gap: 32px }
    .box { position: relative; flex: none; border-radius: 8px 8px 0 0; background: linear-gradient(90deg, transparent calc(50% - 12px), #b98a52 0 calc(50% + 12px), transparent 0), linear-gradient(#d9aa70, #cf9d61) }
    .box span { position: absolute; left: 12px; bottom: 12px; width: 128px; padding: 12px; border-radius: 4px; background: #fff; color: #1c1a16; font-size: 12px; font-weight: 600; line-height: 16px }
    .box ml-bars { height: 40px }
    .belt { height: 56px; background: radial-gradient(circle at 24px 34px, #6b6558 0 10px, transparent 11px) 0 0 / 48px 100%, linear-gradient(#4a453a 0 12px, #1c1a16 0) }`,
})
export class Belt {
  protected readonly boxes = BOXES;
}
