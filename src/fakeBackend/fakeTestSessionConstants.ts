/** Where a fake test serves its app: a loopback address, as the backend's is. */
export const FAKE_TEST_SESSION_URL = 'http://127.0.0.1:41873/pricing'

/** The socket event a change to a test goes out on, as the backend names it. */
export const FAKE_TEST_SESSION_EVENT = 'process:test-session-update'

/** Why the page of a test that does not run is not opened, in the backend's words. */
export const FAKE_TEST_SESSION_NOT_RUNNING =
  'The test isn’t running, so its app can’t open. Start it first.'
