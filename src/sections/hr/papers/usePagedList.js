import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../../redux/api";
import { parseApiError } from "../../../utils/apiHelpers";
import { pageInstead } from "../../performance/listQuery";
import { requestKey } from "../../performance/reportView";

const FINAL = [403, 404, 422];

// One page of a server list. Only the latest answer draws. A page an act
// emptied gives way to the one before it, through `onPage`. `reload` reads
// again and gives the rows, or null when they did not come. `extra` is what the
// answer says beside them, kept while another page is read.
export const usePagedList = (path, params, onPage) => {
  const key = requestKey(path, params);
  const [state, setState] = useState({ rows: [], meta: null, extra: null, loading: true, error: null });

  const toPage = useRef(onPage);
  toPage.current = onPage;
  const seq = useRef(0);

  const reload = useCallback(
    async ({ quiet = false } = {}) => {
      const mine = ++seq.current;
      if (!quiet) setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const { data } = await api.get(key);
        if (mine !== seq.current) return null;
        const { data: list, meta, ...extra } = data;
        const rows = list || [];
        const page = Number(new URLSearchParams(key.split("?")[1]).get("page"));
        const instead = pageInstead({ page, rows, meta });
        if (instead !== null) {
          toPage.current(instead);
          return null;
        }
        setState({ rows, meta: meta || null, extra, loading: false, error: null });
        return rows;
      } catch (err) {
        if (mine !== seq.current) return null;
        const { status, message, errors } = parseApiError(err);
        const error = Object.values(errors ?? {}).flat()[0] ?? message;
        setState((s) => ({ rows: [], meta: null, extra: s.extra, loading: false, error, final: FINAL.includes(status) }));
        return null;
      }
    },
    [key]
  );

  useEffect(() => {
    reload();
    return () => {
      seq.current += 1; // a late answer belongs to the request that is gone
    };
  }, [reload]);

  return { ...state, onRetry: state.final ? undefined : () => reload(), reload };
};
