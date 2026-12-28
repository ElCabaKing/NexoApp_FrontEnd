import { Navigate, type RouteObject } from 'react-router';
import { AdminLayout } from '../features/admin/AdminLayout';
import { InvitationsPage } from '../features/admin/invitations/InvitationsPage';
import { TemplatePage } from '../features/admin/template/TemplatePage';
import { InvitePage } from '../features/auth/InvitePage';
import { LoginPage } from '../features/auth/LoginPage';
import { HomePage } from '../features/members/HomePage';
import { TermsPage } from '../features/terms/TermsPage';
import { TycoonPage } from '../features/tycoon/TycoonPage';
import { AppShell } from './AppShell';
import { RequireAdmin, RequireSession } from './guards';

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  { path: '/invite', element: <InvitePage /> },
  { path: '/terms', element: <TermsPage /> },
  {
    element: <RequireSession />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/', element: <HomePage /> },
          { path: '/tycoon', element: <TycoonPage /> },
          {
            path: '/admin',
            element: <RequireAdmin />,
            children: [
              {
                element: <AdminLayout />,
                children: [
                  { index: true, element: <Navigate to="invitations" replace /> },
                  { path: 'invitations', element: <InvitationsPage /> },
                  { path: 'email', element: <TemplatePage /> },
                  { path: '*', element: <Navigate to="/admin" replace /> },
                ],
              },
            ],
          },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
];
