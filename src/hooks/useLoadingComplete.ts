import { useCallback, useEffect, useRef, useState } from "react";

export function useLoadingComplete() {
  const [showComplete, setShowComplete] = useState(false);
  const timeoutId = useRef<number | undefined>(undefined);

  const markComplete = useCallback(() => {
    if (timeoutId.current !== undefined) {
      window.clearTimeout(timeoutId.current);
    }
    setShowComplete(true);
    timeoutId.current = window.setTimeout(() => {
      setShowComplete(false);
      timeoutId.current = undefined;
    }, 1000);
  }, []);

  useEffect(
    () => () => {
      if (timeoutId.current !== undefined) {
        window.clearTimeout(timeoutId.current);
      }
    },
    [],
  );

  return { showComplete, markComplete };
}
