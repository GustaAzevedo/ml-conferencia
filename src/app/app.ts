import { Component, DOCUMENT, effect, inject } from '@angular/core';
import { RouterOutlet, Routes } from '@angular/router';
import { only } from './account/session';
import { followPages } from '../ui/focus';
import { locale, t } from './shared/language';
import { Texts } from './shared/texts';

const title = (page: keyof Texts['titles']) => () => `${t().titles[page]}, MLConf`;

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: title('checks'), canActivate: [only('MANAGER', 'OPERATOR')], loadComponent: () => import('./checks/check-list').then((m) => m.CheckList) },
  { path: 'checks/new', title: title('newCheck'), canActivate: [only('MANAGER')], loadComponent: () => import('./checks/new-check').then((m) => m.NewCheck) },
  { path: 'checks/:id', title: title('check'), canActivate: [only('MANAGER', 'OPERATOR')], loadComponent: () => import('./checks/check').then((m) => m.CheckScreen) },
  { path: 'team', title: title('team'), canActivate: [only('MANAGER')], loadComponent: () => import('./team/team').then((m) => m.TeamScreen) },
  { path: 'sign-in', title: title('signIn'), loadComponent: () => import('./account/sign-in').then((m) => m.SignIn) },
  { path: '**', redirectTo: '' },
];

@Component({ selector: 'ml-root', imports: [RouterOutlet], template: '<router-outlet />' })
export class App {
  constructor() {
    followPages();
    const page = inject(DOCUMENT).documentElement;
    // Screen readers choose the voice by this.
    effect(() => { page.lang = locale(); });
  }
}
