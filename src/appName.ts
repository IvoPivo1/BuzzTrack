import app from '../app.json';

/** The name people see. It is set in app.json; other files that need it are checked by appName.test.ts. */
export const APP_NAME = app.expo.name;

/** Where the web version lives. Friend links point here, also those sent from a phone. */
export const WEB_ADDRESS = 'https://buzzotek.app';
