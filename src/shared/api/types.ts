/** Shapes of the backend API (see the backend README). */
export interface User {
  id: string;
  email: string;
  displayName: string;
  role: 'ADMIN' | 'MEMBER';
}

/** What people see of each other: no email. */
export type Member = Pick<User, 'id' | 'displayName'>;

export interface Invitation {
  id: string;
  email: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  createdAt: string;
  expiresAt: string;
  delivery: {
    status: 'pending' | 'sent' | 'failed';
    lastSentAt: string | null;
    error: string | null;
  };
}

export interface TemplateContent {
  subject: string;
  html: string;
  text: string;
}

export interface EmailTemplate extends TemplateContent {
  key: string;
  updatedAt: string;
  placeholders: string[];
  requiredPlaceholders: string[];
}
