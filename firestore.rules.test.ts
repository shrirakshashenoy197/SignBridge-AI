/**
 * Payload-First Security Test Specification for SignBridge AI Firestore Rules.
 * Verifies all 12 adversarial payloads against the hardened rules invariants.
 */

export interface SecurityTestCase {
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    name: '01. Unauthenticated read denied',
    operation: 'get',
    path: '/users/u1/favourites/fav1',
    authUid: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '02. Cross-user read denied',
    operation: 'get',
    path: '/users/u1/favourites/fav1',
    authUid: 'u2',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '03. Cross-user list scraping denied',
    operation: 'list',
    path: '/users/u1/favourites',
    authUid: 'u2',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '04. Listing /users collection denied',
    operation: 'list',
    path: '/users',
    authUid: 'u1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '05. Identity spoofing on create denied',
    operation: 'create',
    path: '/users/u1/favourites/fav1',
    authUid: 'u1',
    payload: { id: 'fav1', userId: 'u2', text: 'Help', language: 'en' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '06. Shadow field injection denied',
    operation: 'create',
    path: '/users/u1/favourites/fav1',
    authUid: 'u1',
    payload: { id: 'fav1', userId: 'u1', text: 'Help', language: 'en', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '07. Invalid ID poisoning denied',
    operation: 'create',
    path: '/users/u1/favourites/bad$id',
    authUid: 'u1',
    payload: { id: 'bad$id', userId: 'u1', text: 'Help', language: 'en' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '08. Oversized text > 200 chars denied',
    operation: 'create',
    path: '/users/u1/favourites/fav1',
    authUid: 'u1',
    payload: { id: 'fav1', userId: 'u1', text: 'a'.repeat(201), language: 'en' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '09. Client-forged timestamp denied',
    operation: 'create',
    path: '/users/u1/favourites/fav1',
    authUid: 'u1',
    payload: { id: 'fav1', userId: 'u1', text: 'Help', language: 'en', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Immutable field tampering on update denied',
    operation: 'update',
    path: '/users/u1/signLabels/slot-0',
    authUid: 'u1',
    payload: { slotIndex: 4, label: 'Pain' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Oversized sign sample array > 120 denied',
    operation: 'update',
    path: '/users/u1/signLabels/slot-0',
    authUid: 'u1',
    payload: { samples: new Array(121).fill({ handCount: 1, vector: new Array(63).fill(0) }) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unmapped collection write denied',
    operation: 'create',
    path: '/conversations/msg1',
    authUid: 'u1',
    payload: { text: 'should never be stored' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '13. Cross-user motionSamples list denied',
    operation: 'list',
    path: '/users/u1/motionSamples',
    authUid: 'u2',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '14. Oversized motion sequence length denied',
    operation: 'create',
    path: '/users/u1/motionSamples/ms-1',
    authUid: 'u1',
    payload: {
      id: 'ms-1',
      userId: 'u1',
      version: 2,
      label: 'I need water',
      handCount: 1,
      frameCount: 30,
      sequence: new Array(9999).fill(0),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '15. Oversized motion phrase label > 120 chars denied',
    operation: 'create',
    path: '/users/u1/motionSamples/ms-2',
    authUid: 'u1',
    payload: {
      id: 'ms-2',
      userId: 'u1',
      version: 2,
      label: 'a'.repeat(121),
      handCount: 1,
      frameCount: 30,
      sequence: new Array(4650).fill(0),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '16. Motion sample update denied (immutable)',
    operation: 'update',
    path: '/users/u1/motionSamples/ms-1',
    authUid: 'u1',
    payload: { label: 'Tampered' },
    expected: 'PERMISSION_DENIED',
  },
];
