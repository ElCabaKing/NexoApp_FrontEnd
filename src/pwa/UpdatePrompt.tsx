import { useEffect, useRef, useState } from 'react';

export type Register = (options: {
  onNeedRefresh: () => void;
  onNeedReload: () => void;
}) => () => Promise<void>;

interface Props {
  register: Register;
  reload?: () => void;
}

const reloadPage = () => window.location.reload();

/** Offers a new version; the page never reloads unless the person asks. */
export function UpdatePrompt({ register, reload = reloadPage }: Props) {
  const [available, setAvailable] = useState(false);
  const update = useRef<() => Promise<void>>(null);
  const asked = useRef(false);
  // Another tab already switched versions: reloading is all that is left.
  const switched = useRef(false);

  useEffect(() => {
    update.current ??= register({
      onNeedRefresh: () => setAvailable(true),
      onNeedReload: () => {
        switched.current = true;
        if (asked.current) reload();
      },
    });
  }, [register, reload]);

  function apply() {
    asked.current = true;
    if (switched.current) reload();
    else void update.current?.();
  }

  if (!available) return null;
  return (
    <div className="update" role="status">
      <span>Hay una versión nueva.</span>
      <button type="button" className="btn sun" onClick={apply}>
        Actualizar
      </button>
    </div>
  );
}
