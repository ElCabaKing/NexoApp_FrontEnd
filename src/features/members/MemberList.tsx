import type { Member } from '../../shared/api/types';
import { Avatar, PersonTitle } from '../../shared/ui/Avatar';

export function MemberList({ members, currentId }: { members: Member[]; currentId: string }) {
  return (
    <ul className="cards">
      {members.map(({ id, displayName }) => (
        <li key={id} className="field card">
          <Avatar name={displayName} id={id} />
          <b className="break">
            {displayName}
            <PersonTitle id={id} />
          </b>
          {id === currentId && <span className="tag">Tú</span>}
        </li>
      ))}
    </ul>
  );
}
