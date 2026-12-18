import { useCallback, useRef, useState } from "react";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { confirmProposal, discard, edit, flushPlan, rowFromServer, saveDone, saveFailed, saveStarted, settled, withRefusals } from "./hrGrid";

// The grid's rows and their saves (hrGrid.js holds the rules). A ref is the
// truth, so a save that answers late reads the row as it is now, not as it
// was when the save began; React state only draws it.
export const useGridRows = () => {
  const rowsRef = useRef([]);
  const inflight = useRef(new Map());
  const [rows, setRows] = useState([]);

  const commit = useCallback((next) => {
    rowsRef.current = next;
    setRows(next);
  }, []);
  const update = useCallback((id, change) => commit(rowsRef.current.map((row) => (row.id === id ? change(row) : row))), [commit]);
  const find = (id) => rowsRef.current.find((row) => row.id === id);

  /** A fresh page: its rows, with the refusals of the last submit put back. */
  const replace = useCallback((serverRows, refused) => commit(withRefusals(serverRows.map(rowFromServer), refused)), [commit]);

  const saveRow = useCallback(
    async (id) => {
      const row = find(id);
      if (!row) return true;
      const { row: started, body } = saveStarted(row);
      update(id, () => started);
      if (!body) return started.state !== "failed";

      const request = (async () => {
        try {
          const response = await api.put(`/performance/evaluations/${id}/parts/hr`, body);
          update(id, (current) => saveDone(current, response.data.data?.criteria ?? []));
        } catch (err) {
          update(id, (current) => saveFailed(current, parseApiError(err).message));
        } finally {
          inflight.current.delete(id);
        }
      })();
      inflight.current.set(id, request);
      await request;
      // Typed while it was saving: save that too.
      if (find(id)?.again) return saveRow(id);
      return find(id)?.state !== "failed";
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [update]
  );

  /** Saves every unsaved row and waits for those saving. False when one could not be saved. */
  const flush = useCallback(async () => {
    const plan = flushPlan(rowsRef.current);
    if (plan.blocked) return false;
    await Promise.all([...inflight.current.values(), ...plan.save.map((id) => saveRow(id))]);
    // A save queued meanwhile (typed during the flush) starts another request.
    while (inflight.current.size > 0) await Promise.all([...inflight.current.values()]);
    return settled(rowsRef.current);
  }, [saveRow]);

  return {
    rows,
    replace,
    flush,
    saveRow,
    edit: (id, criterion, patch) => update(id, (row) => edit(row, criterion, patch)),
    // «تأكيد» is a choice made: saved at once, since the button it was goes
    // away with the click and the row may never see focus leave it.
    confirm: (id, criterion, proposed) => {
      update(id, (row) => confirmProposal(row, criterion, proposed));
      saveRow(id);
    },
    discard: (id) => update(id, discard),
  };
};
