import * as React from "react";

export function usePresentation() {
  const [on, setOn] = React.useState(false);
  const mine = React.useRef(false);

  React.useEffect(() => {
    const sync = () => {
      const full = document.fullscreenElement === document.documentElement;
      if (!full) mine.current = false;
      setOn(full && mine.current);
    };
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      if (mine.current && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      mine.current = false;
    };
  }, []);

  const toggle = React.useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    mine.current = true;
    document.documentElement.requestFullscreen().catch(() => {
      mine.current = false;
    });
  }, []);

  return { on, toggle, supported: typeof document !== "undefined" && document.fullscreenEnabled };
}

export type Presentation = ReturnType<typeof usePresentation>;
