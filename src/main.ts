import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { App, routes } from './app/app';
import { csrfReady } from './app/shared/csrf';

bootstrapApplication(App, {
  providers: [
    provideHttpClient(withInterceptors([csrfReady])),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
  ],
}).catch((error) => console.error(error));
