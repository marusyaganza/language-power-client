import { useCallback, useEffect, useRef } from "react";
import { useBlocker } from "react-router-dom";

/**
 * Asks before leaving a page with unsaved changes: in-app navigation is blocked (show `blocker` in
 * `LeaveConfirmModal`), and closing or reloading the tab gets the browser's own prompt.
 *
 * Call `allowLeaving()` right before navigating away after a save: the form is still dirty then, and
 * the navigation happens before React re-renders with any new state, so the check reads refs.
 */
export function useLeaveGuard(dirty: boolean) {
  const dirtyRef = useRef(dirty);
  const allowedRef = useRef(false);

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) =>
        dirtyRef.current && !allowedRef.current && currentLocation.pathname !== nextLocation.pathname,
      [],
    ),
  );

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const allowLeaving = useCallback(() => {
    allowedRef.current = true;
  }, []);

  return { blocker, allowLeaving };
}
