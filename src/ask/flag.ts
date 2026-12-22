/**
 * "Ask a teacher" (D77) is not open to students yet: it shows only when the app is opened with
 * `?ask=1` (or `?ask=setup`, which also offers the admin's first sign-up). Without it nothing of it
 * is drawn, loaded or asked from the network. To open it for everyone, set ASK_ON to true.
 */
const asked =
  typeof location !== 'undefined' ? new URLSearchParams(location.search).get('ask') : null;
export const ASK_ON = asked !== null;
export const ASK_SETUP = asked === 'setup';
