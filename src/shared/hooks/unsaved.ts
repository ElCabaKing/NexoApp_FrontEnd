import { useEffect } from 'react';

let editorsWithChanges = 0;

/** Lets actions outside an editor (logout) ask before throwing work away. */
export const hasUnsavedChanges = () => editorsWithChanges > 0;

export function useUnsavedChanges(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    editorsWithChanges++;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      editorsWithChanges--;
      window.removeEventListener('beforeunload', warn);
    };
  }, [dirty]);
}
