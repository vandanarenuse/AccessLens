import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAccessLens } from 'accesslens';

import { routes } from './app.routes';
import { DEMO_ROLE_MAP } from './configs/permission-configs';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideAccessLens({ roleMap: DEMO_ROLE_MAP }),
  ],
};
