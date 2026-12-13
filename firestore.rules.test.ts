// Security Rules Verification Specification for Personal Bio & Portfolio
// Covers the 12 adversarial payloads defined in security_spec.md

export interface SecurityTestCase {
  id: string;
  description: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated list on messages',
    collection: 'messages',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Unauthenticated get on appointments',
    collection: 'appointments/appt_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Unauthenticated update on publicPortfolio/profile',
    collection: 'publicPortfolio/profile',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { fullName: 'Attacker' },
  },
  {
    id: 'DD-04',
    description: 'Non-admin self-registration in admins collection',
    collection: 'admins/attacker_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { email: 'attacker@example.com', role: 'admin' },
  },
  {
    id: 'DD-05',
    description: 'Unverified email spoofing admin email on settings update',
    collection: 'publicPortfolio/settings',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Shadow field injection in visitor message',
    collection: 'messages/msg_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      name: 'Visitor',
      contact: 'visitor@example.com',
      message: 'Hello world',
      status: 'unread',
      isVerified: true,
    },
  },
  {
    id: 'DD-07',
    description: 'State shortcutting status on message create',
    collection: 'messages/msg_2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      name: 'Visitor',
      contact: 'visitor@example.com',
      message: 'Hello world',
      status: 'replied',
    },
  },
  {
    id: 'DD-08',
    description: 'Forged timestamp on appointment create',
    collection: 'appointments/appt_2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      name: 'Visitor',
      contact: '01700000000',
      date: '2026-12-20',
      time: '10:00 AM',
      subject: 'Project Talk',
      status: 'pending',
      createdAt: '2020-01-01T00:00:00Z',
    },
  },
  {
    id: 'DD-09',
    description: 'Malformed date in appointment create',
    collection: 'appointments/appt_3',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      name: 'Visitor',
      contact: '01700000000',
      date: 'not-a-date',
      time: '10:00 AM',
      subject: 'Project Talk',
      status: 'pending',
    },
  },
  {
    id: 'DD-10',
    description: 'Oversized message body (> 2000 chars)',
    collection: 'messages/msg_3',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      name: 'Visitor',
      contact: 'visitor@example.com',
      message: 'A'.repeat(5000),
      status: 'unread',
    },
  },
  {
    id: 'DD-11',
    description: 'Public access to hidden portfolioItem (isPublic == false)',
    collection: 'portfolioItems/hidden_item',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Non-admin read on adminSecurity/pinConfig',
    collection: 'adminSecurity/pinConfig',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
];
