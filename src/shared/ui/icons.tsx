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

export const PlansIcon = () => (
  <Icon>
    <path d="M4 5h16v16H4zM4 10h16M8 2v5m8-5v5" />
  </Icon>
);

export const MoneyIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M15 9q-1-2-3-2t-3 2 3 3 3 3-3 2-3-2M12 5v2m0 10v2" />
  </Icon>
);

export const GroupIcon = () => (
  <Icon>
    <path d="M4 20v-6m5 6V9m6 11v-8m5 8V4" />
  </Icon>
);

export const BellIcon = () => (
  <Icon>
    <path d="M6 17V10a6 6 0 0 1 12 0v7l2 2H4zM10 22h4" />
  </Icon>
);

export const AdminIcon = () => (
  <Icon>
    <path d="M12 2 4 5v7q0 7 8 10 8-3 8-10V5z" />
  </Icon>
);
