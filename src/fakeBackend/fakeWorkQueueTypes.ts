import type { FakeRouteRequest } from './fakeBackendTypes'

/** How a fake queue, supervisor or stop list ends a request it refuses, as the real backend does. */
export type FakeWorkRefuse = FakeRouteRequest['refuse']
