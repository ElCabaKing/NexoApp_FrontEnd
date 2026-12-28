import type { ReactNode } from 'react';

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const HomeIcon = () => (
  <Icon>
    <path d="m3 11 9-8 9 8v10h-6v-6H9v6H3z" />
  </Icon>
);

export const AdminIcon = () => (
  <Icon>
    <path d="M12 2 4 5v7q0 7 8 10 8-3 8-10V5z" />
  </Icon>
);
