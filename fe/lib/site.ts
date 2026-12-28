/** The only place the product name lives. */
export const SITE_NAME = 'Vidargo';
export const REPORT_WINDOW = 3;
export const MEDIATION_WINDOW = 7;

/**
 * Set when the app has its own address, such as https://app.example.com. Left
 * empty, the landing page is `/` and the app is `/app` on one address.
 */
const APP_ORIGIN = process.env.NEXT_PUBLIC_APP_ORIGIN ?? '';

/** The app's first page, seen from inside the app. */
export const APP_HOME = APP_ORIGIN ? '/' : '/app';

/** A link into the app that also works from the landing page's address. */
export function appUrl(path = ''): string {
  return APP_ORIGIN ? `${APP_ORIGIN}${path}` : path || APP_HOME;
}
