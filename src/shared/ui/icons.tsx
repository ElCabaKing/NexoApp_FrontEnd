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

export const GameIcon = () => (
  <Icon>
    <path d="M5 10 4 3l5 4h6l5-4-1 7q3 11-7 11T5 10zM9 13v.1m6-.1v.1" />
  </Icon>
);

export const AdminIcon = () => (
  <Icon>
    <path d="M12 2 4 5v7q0 7 8 10 8-3 8-10V5z" />
  </Icon>
);
