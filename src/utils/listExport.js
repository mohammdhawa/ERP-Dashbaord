// A list as an Excel file (API doc §8.12): the list's own query, every page of
// it. Pure, so `node --test` loads it with each page's own query builder.

/** What the file is asked with: the list's params as they are, but for the page. */
export const exportPath = (path, params = {}) => {
  const query = new URLSearchParams(Object.entries(params).filter(([key]) => key !== "page" && key !== "per_page")).toString();
  return `${path}/export${query ? `?${query}` : ""}`;
};

/** Off until the list on screen is the one the filters ask for, and has somebody in it. */
export const canExport = ({ loading, error, total, problem }) => !loading && !error && !problem && total > 0;
