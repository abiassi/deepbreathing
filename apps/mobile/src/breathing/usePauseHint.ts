import { useCallback, useEffect, useMemo, useState } from 'react';

export const PAUSE_HINT_FADE_MS = 500;

export function usePauseHint(running: boolean, mode: string) {
  const [interaction, setInteraction] = useState(0);
  const revealPauseHint = useCallback(() => {
    if (running) setInteraction(count => count + 1);
  }, [running]);

  // Each start, resume or interaction gets its own deadline. A late timeout
  // from the previous window cannot hide a freshly revealed hint.
  const hintWindow = useMemo(() => running ? { mode, interaction } : null, [running, mode, interaction]);
  const [expired, setExpired] = useState<typeof hintWindow>(null);
  useEffect(() => {
    if (!hintWindow) return;
    const timer = setTimeout(() => setExpired(hintWindow), 3000);
    return () => clearTimeout(timer);
  }, [hintWindow]);

  return { pauseHintVisible: running && hintWindow !== expired, revealPauseHint };
}
