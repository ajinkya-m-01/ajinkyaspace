import { useCallback, useEffect, useState } from "react";
import { fetchActiveProjects } from "@/lib/projects";
import type { Project } from "@/lib/projects";

interface State {
  projects: Project[];
  loading: boolean;
  error: boolean;
}

/** Loads active projects from the API, with retry and a "server is waking up" hint. */
export function useProjects() {
  const [state, setState] = useState<State>({ projects: [], loading: true, error: false });
  const [attempt, setAttempt] = useState(0);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: false }));
    fetchActiveProjects(controller.signal)
      .then((projects) => setState({ projects, loading: false, error: false }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ projects: [], loading: false, error: true });
      });
    return () => controller.abort();
  }, [attempt]);

  // Free-tier hosts can take a while to cold-start; tell the visitor instead of looking frozen.
  useEffect(() => {
    if (!state.loading) {
      setSlow(false);
      return;
    }
    const timer = window.setTimeout(() => setSlow(true), 6000);
    return () => window.clearTimeout(timer);
  }, [state.loading]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  return { ...state, slow, retry };
}
