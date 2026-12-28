import app from '../app.json';

/** The name people see. It is set in app.json; other files that need it are checked by appName.test.ts. */
export const APP_NAME = app.expo.name;

/**
 * The website. Friend links point here, also those sent from phones that never update, so
 * vercel.json has to keep sending /friends to the web version in /app.
 */
export const WEB_ADDRESS = 'https://buzzotek.app';
