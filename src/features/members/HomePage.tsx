import { useCallback } from 'react';
import { Link } from 'react-router';
import type { Member } from '../../shared/api/types';
import { useResource } from '../../shared/hooks/useResource';
import { ResourceView } from '../../shared/ui/feedback';
import { Goyo } from '../../shared/ui/Goyo';
import { useApi, useUser } from '../auth/session';
import { MemberList } from './MemberList';
import { Today } from './Today';

export function HomePage() {
  const api = useApi();
  const user = useUser();
  const isAdmin = user.role === 'ADMIN';
  const members = useResource(useCallback(() => api.request<Member[]>('/members'), [api]));

  return (
    <>
      <div className="hero">
        <div className="tx">
          <h1>Hola, {user.displayName}</h1>
          <p>{isAdmin ? 'Desde aquí administras la app.' : 'Este es nuestro lugar.'}</p>
          {!isAdmin && (
            <Link className="btn sun start" to="/tycoon">
              Jugar a Nexo Tycoon
            </Link>
          )}
        </div>
        <Goyo crown={false} />
      </div>
      <div className="view">
        {!isAdmin && <Today />}
        <ResourceView resource={members}>
          {(list) =>
            list.length === 0 ? (
              <div className="field">
                <p>Todavía no se ha unido nadie.</p>
                {isAdmin && (
                  <Link className="btn start" to="/admin/invitations">
                    Invitar a alguien
                  </Link>
                )}
              </div>
            ) : (
              <>
                <h2>
                  {list.length} {list.length === 1 ? 'integrante' : 'integrantes'}
                </h2>
                <MemberList members={list} currentId={user.id} />
              </>
            )
          }
        </ResourceView>
      </div>
    </>
  );
}
