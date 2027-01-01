import * as React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { parseListParams, writeListParams, type ListParams } from "./listState";

interface StepState {
  vf?: Record<string, unknown>;
  vopen?: boolean;
}

export function useListUrl() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = React.useMemo(() => parseListParams(location.search), [location.search]);
  const stepNow = (location.state as StepState | null) ?? {};
  const step = React.useRef<StepState>(stepNow);
  React.useLayoutEffect(() => {
    step.current = stepNow;
  });
  const [initialFilters] = React.useState(() => stepNow.vf);

  const go = React.useCallback(
    (next: Partial<ListParams>, opts: { push?: boolean; state?: StepState } = {}) => {
      const search = writeListParams(window.location.search, next);
      const state = opts.state ?? { vf: step.current.vf, vopen: step.current.vopen };
      step.current = state;
      navigate({ search: search ? `?${search}` : "" }, { replace: !opts.push, state, preventScrollReset: true });
    },
    [navigate],
  );

  const set = React.useCallback(
    (next: Partial<ListParams>) => {
      const search = writeListParams(window.location.search, next);
      if (search !== window.location.search.replace(/^\?/, "")) go(next);
    },
    [go],
  );

  const open = React.useCallback(
    (no: string) => {
      if (parseListParams(window.location.search).open) return set({ p: no, open: true });
      set({ p: no });
      go({ p: no, open: true }, { push: true, state: { vf: step.current.vf, vopen: true } });
    },
    [go, set],
  );

  const close = React.useCallback(() => {
    if (!parseListParams(window.location.search).open) return;
    if (step.current.vopen) navigate(-1);
    else go({ open: false }, { state: { vf: step.current.vf } });
  }, [go, navigate]);

  const saveFilters = React.useCallback(
    (vf: Record<string, unknown>) => {
      if (JSON.stringify(vf) === JSON.stringify(step.current.vf)) return;
      go({}, { state: { vf, vopen: step.current.vopen } });
    },
    [go],
  );

  return { params, set, open, close, saveFilters, initialFilters };
}
