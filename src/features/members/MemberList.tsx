import type { Member } from '../../shared/api/types';
import { Avatar } from '../../shared/ui/Avatar';

export function MemberList({ members, currentId }: { members: Member[]; currentId: string }) {
  return (
    <ul className="cards">
      {members.map(({ id, displayName }) => (
        <li key={id} className="field card">
          <Avatar name={displayName} id={id} />
          <b className="break">{displayName}</b>
          {id === currentId && <span className="tag">Tú</span>}
        </li>
      ))}
    </ul>
  );
}
