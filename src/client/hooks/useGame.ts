import { useCallback, useEffect, useState } from 'react';
import { playerId } from '../identity';
import type {
  Choice,
  InitResponse,
  ReportResponse,
  ScoreCommentResponse,
  SubmitResponse,
  VoteResponse,
} from '../../shared/types';

type State = {
  data: InitResponse | null;
  loading: boolean;
  error: string | null;
};

export const useGame = () => {
  const [state, setState] = useState<State>({
    data: null,
    loading: true,
    error: null,
  });

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/init?clientId=${encodeURIComponent(playerId())}`);
      const json = (await res.json()) as InitResponse;
      setState({
        data: json,
        loading: false,
        error: json.ok ? null : (json.message ?? 'Could not load today’s case'),
      });
    } catch (error) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Network error',
      }));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const vote = useCallback(
    async (choice: Choice, secondsTaken: number): Promise<VoteResponse | null> => {
      try {
        const res = await fetch('/api/vote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            choice,
            secondsTaken,
            clientId: playerId(),
          }),
        });
        const json = (await res.json()) as VoteResponse;
        if (!json.ok) {
          setState((prev) => ({ ...prev, error: json.message }));
          return json;
        }
        setState((prev) =>
          prev.data
            ? {
                ...prev,
                error: null,
                data: {
                  ...prev.data,
                  myVote: choice,
                  crowd: json.crowd,
                  profile: json.profile,
                  rank: json.rank,
                },
              }
            : prev
        );
        return json;
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error.message : 'Vote failed',
        }));
        return null;
      }
    },
    []
  );

  const submit = useCallback(
    async (
      sender: string,
      body: string,
      verdict: Choice
    ): Promise<SubmitResponse | null> => {
      try {
        const res = await fetch('/api/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sender, body, verdict }),
        });
        const json = (await res.json()) as SubmitResponse;
        setState((prev) => ({
          ...prev,
          data: prev.data ? { ...prev.data, queue: json.queue } : prev.data,
        }));
        return json;
      } catch {
        return null;
      }
    },
    []
  );

  const report = useCallback(async (): Promise<ReportResponse | null> => {
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: playerId() }),
      });
      return (await res.json()) as ReportResponse;
    } catch {
      return null;
    }
  }, []);

  const postScore = useCallback(async (): Promise<ScoreCommentResponse | null> => {
    try {
      const res = await fetch('/api/score-comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: playerId() }),
      });
      return (await res.json()) as ScoreCommentResponse;
    } catch {
      return null;
    }
  }, []);

  return { ...state, vote, submit, postScore, report, reload: load };
};
