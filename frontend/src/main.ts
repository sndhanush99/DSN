import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err) => {
  console.error(err);
  const status = document.getElementById('dsn-startup-status');
  if (status) {
    status.textContent = 'The portfolio could not start. Please refresh the page.';
    status.setAttribute('role', 'alert');
    status.closest('.dsn-startup')?.classList.add('dsn-startup-failed');
  }
});
