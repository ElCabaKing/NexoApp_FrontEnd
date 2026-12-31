import { Navigate, type RouteObject } from 'react-router';
import { AdminLayout } from '../features/admin/AdminLayout';
import { InvitationsPage } from '../features/admin/invitations/InvitationsPage';
import { SitePage } from '../features/admin/site/SitePage';
import { TemplatePage } from '../features/admin/template/TemplatePage';
import { AssaultPage } from '../features/assault/AssaultPage';
import { InvitePage } from '../features/auth/InvitePage';
import { LoginPage } from '../features/auth/LoginPage';
import { ExpensesPage } from '../features/expenses/ExpensesPage';
import { GroupPage } from '../features/group/GroupPage';
import { HomePage } from '../features/members/HomePage';
import { PlansPage } from '../features/plans/PlansPage';
import { RequireOpenSite } from '../features/site/ClosedPage';
import { TermsPage } from '../features/terms/TermsPage';
import { TowerPage } from '../features/tower/TowerPage';
import { TycoonPage } from '../features/tycoon/TycoonPage';
import { AppShell } from './AppShell';
import { GamesLayout } from './GamesLayout';
import { RequireAdmin, RequireMember, RequireSession } from './guards';

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireOpenSite />,
    children: [
      { path: '/invite', element: <InvitePage /> },
      { path: '/terms', element: <TermsPage /> },
    ],
  },
  {
    element: <RequireSession />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/', element: <HomePage /> },
          {
            element: <RequireMember />,
            children: [
              { path: '/plans', element: <PlansPage /> },
              {
                path: '/tycoon',
                element: <GamesLayout />,
                children: [
                  { index: true, element: <TycoonPage /> },
                  { path: 'assault', element: <AssaultPage /> },
                  { path: 'tower', element: <TowerPage /> },
                ],
              },
              { path: '/expenses', element: <ExpensesPage /> },
              { path: '/group', element: <GroupPage /> },
            ],
          },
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
                  { path: 'site', element: <SitePage /> },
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
