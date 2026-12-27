// How often the frame reads the core on every screen (App.tsx). Here so a screen (SETTINGS) can
// name them without importing App.

/** Spec section 5: status every 1 s. */
export const STATUS_POLL_MS = 1000;
/** The radio side for the header and status strip: the scanner every 2 s, health every 5 s (as RADIO and HEALTH read them). */
export const SCANNER_POLL_MS = 2000;
export const HEALTH_POLL_MS = 5000;
/** The TX indicator (tx_state, frame/tx.ts): often enough to follow a key, and light: the core asks the controller once. */
export const TX_POLL_MS = 250;
/** The services list (services_list), for the status strip and every send's check: every 5 s. */
export const SERVICES_POLL_MS = 5000;
