import type { ReactNode } from 'react';
import { Goyo } from '../../shared/ui/Goyo';

export function GateLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="gate">
      <div className="art">
        <Goyo />
      </div>
      <div className="in">
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}
