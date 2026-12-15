import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../redux/api";
import { toastNotify } from "../../utils";
import { parseApiError } from "../../utils/apiHelpers";
import { refusalPlan, refusalText } from "./taskActs";

// One task or one series, and the acts on it: each act answers with the record
// as it now is, which is drawn as it comes. `visit` is the address's key: a
// notification about the record already open leads to the same address, and the
// record is then read again, quietly, so nothing half-typed is lost.
export const useRecord = (path, visit) => {
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  // Only the latest answer draws.
  const seq = useRef(0);
  const load = useCallback(
    async ({ quiet = false } = {}) => {
      const mine = ++seq.current;
      if (!quiet) setLoading(true);
      try {
        const response = await api.get(path);
        if (mine !== seq.current) return;
        setRecord(response.data.data);
        setError(null);
      } catch (err) {
        if (mine !== seq.current) return;
        const parsed = parseApiError(err);
        // A quiet re-read that failed on the way leaves what is shown; a 403 or
        // 404 means the record is no longer this user's to see.
        if (quiet && ![403, 404].includes(parsed.status)) {
          toastNotify(parsed.message, "error");
          return;
        }
        setRecord(null);
        setError(parsed.message);
        setErrorStatus(parsed.status);
      } finally {
        if (mine === seq.current) setLoading(false);
      }
    },
    [path]
  );

  useEffect(() => {
    load();
  }, [load]);

  const visited = useRef(visit);
  useEffect(() => {
    if (visited.current === visit) return;
    visited.current = visit;
    load({ quiet: true });
  }, [visit, load]);

  // Sends one act. A refusal is a toast, with a re-read when the record may
  // have moved on; with `inModal`, one the user can correct is thrown to the
  // open window, or the form that sent it, instead. Gives true when done.
  const act = async (request, { inModal = false } = {}) => {
    if (busy) return false;
    setBusy(true);
    try {
      const response = await request();
      seq.current += 1; // a re-read still on its way is older than this answer
      setLoading(false);
      // A delete answers with no record: the caller leaves the page.
      if (response.data.data) setRecord(response.data.data);
      toastNotify(response.data.message, "success");
      return true;
    } catch (err) {
      const parsed = parseApiError(err);
      const plan = refusalPlan(parsed);
      if (plan.reread) load({ quiet: true });
      if (inModal && plan.keepOpen) throw parsed;
      toastNotify(refusalText(parsed), "error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    record,
    loading,
    error,
    // Trying again cannot help a refusal.
    onRetry: [403, 404].includes(errorStatus) ? undefined : () => load(),
    busy,
    act,
    reread: () => load({ quiet: true }),
  };
};
