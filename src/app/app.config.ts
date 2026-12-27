import { ApplicationConfig, inject, provideAppInitializer } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { ConferenceSessionService } from './domains/conference/services/conference-session.service';

import { routes } from './app.routes';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(), provideAppInitializer(() => void inject(ConferenceSessionService).restore()), provideRouter(routes), provideAnimationsAsync()]
};
