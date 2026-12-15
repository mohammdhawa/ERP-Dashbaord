import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import DataTableServer from "../../components/DataTableServer";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { toastNotify } from "../../utils";

const PER_PAGE = 15;

// A page of server rows, opened by a click: the tasks lists, a series'
// occurrences, the series list. The title is a real link as well, since a
// handler on a <tr> cannot be reached by keyboard. `query(page, perPage)` gives the request's
// params and must be memoised; `onPage` must be stable. `rowPath(row)` is
// where a row leads, `from` the address to come back to.
const TaskTable = ({ path = "/tasks", query, columns, rowPath, page, onPage, from, emptyMessage = "لا توجد مهام" }) => {
  const navigate = useNavigate();
  const [itemsPerPage, setItemsPerPage] = useState(PER_PAGE);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null);

  const params = useMemo(() => query(page, itemsPerPage), [query, page, itemsPerPage]);

  // Only the latest request draws: an earlier answer may arrive last.
  const seq = useRef(0);
  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(path, { params });
      if (mine !== seq.current) return;
      const data = response.data.data || [];
      const nextMeta = response.data.meta || null;
      // The last row of the last page was dealt with: step back.
      if (data.length === 0 && params.page > 1) {
        onPage(Math.min(params.page - 1, Math.max(nextMeta?.last_page || 1, 1)));
        return;
      }
      setRows(data);
      setMeta(nextMeta);
    } catch (err) {
      if (mine !== seq.current) return;
      const parsed = parseApiError(err);
      if (parsed.status === 0) toastNotify(parsed.message, "error");
      setError(parsed.message);
      setErrorStatus(parsed.status);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [path, params, onPage]);

  useEffect(() => {
    load();
  }, [load]);

  const address = useCallback((row) => `${import.meta.env.BASE_URL}${rowPath(row)}`, [rowPath]);
  const linked = useMemo(
    () =>
      columns.map((column) =>
        column.key === "title"
          ? {
              ...column,
              render: (title, row) =>
                column.render(
                  <Link to={address(row)} state={{ from }}>
                    {title}
                  </Link>,
                  row
                ),
            }
          : column
      ),
    [columns, address, from]
  );

  return (
    <DataTableServer
      columns={linked}
      data={rows}
      loading={loading}
      error={error}
      onRetry={errorStatus === 403 ? undefined : load}
      emptyMessage={emptyMessage}
      currentPage={meta?.current_page || page}
      totalPages={meta?.last_page || 1}
      dataCount={meta?.total || 0}
      onPageChange={onPage}
      itemsPerPage={meta?.per_page ?? itemsPerPage}
      onItemsPerPageChange={(size) => {
        onPage(1);
        setItemsPerPage(size);
      }}
      showActions={false}
      onRowClick={(row) => navigate(address(row), { state: { from } })}
    />
  );
};

export default TaskTable;
