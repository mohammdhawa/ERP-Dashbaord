import { useCallback, useEffect, useState } from "react";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { keptFor, requestKey } from "./reportView";

// One report, read for the filters as they are now. An answer is kept with the
// request it was asked with, so numbers are gone from the very render in which
// a filter changes, and a late answer never stands under other filters.
const FINAL = [403, 404, 422];

export const useReport = (path, params, { enabled = true } = {}) => {
  const key = requestKey(path, params);
  const [answer, setAnswer] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    let gone = false;
    api
      .get(key)
      .then((response) => !gone && setAnswer({ key, attempt, data: response.data.data }))
      .catch((err) => {
        if (gone) return;
        const { status, message, errors } = parseApiError(err);
        setAnswer({ key, attempt, error: Object.values(errors ?? {}).flat()[0] ?? message, final: FINAL.includes(status) });
      });
    return () => {
      gone = true;
    };
  }, [key, enabled, attempt]);

  const retry = useCallback(() => {
    setAnswer(null);
    setAttempt((n) => n + 1);
  }, []);

  // Reads again and keeps what is shown until the answer comes.
  const refresh = useCallback(() => setAttempt((n) => n + 1), []);

  const settled = enabled && answer?.key === key;
  return {
    data: enabled ? keptFor(answer, key) : null,
    loading: enabled && !settled,
    error: settled ? answer.error ?? null : null,
    onRetry: settled && answer.error && !answer.final ? retry : undefined,
    refresh,
    // What is shown is from before the last `refresh`.
    refreshing: settled && answer.attempt !== attempt,
  };
};
