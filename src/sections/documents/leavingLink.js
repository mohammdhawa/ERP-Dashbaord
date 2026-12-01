// Whether a click on a link would take this tab to another screen of the app,
// and where (path + query). Null for everything that leaves this screen as it
// is: a new tab or window (modifier keys, middle click, target=_blank), a
// download, another site, the same screen, or a click already handled.
//
// The template editor asks before such a leave while its page is unsaved: the
// app's BrowserRouter has no navigation blocker, and the sidebar, breadcrumbs
// and header are all plain in-app links (final review, 2026-12-01).
export const leavingLinkHref = (event, anchor, location) => {
  if (!anchor || event.defaultPrevented) return null;
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute?.("download")) return null;
  if (!anchor.href) return null;

  let url;
  try {
    url = new URL(anchor.href, location.origin);
  } catch {
    return null;
  }
  if (url.origin !== location.origin) return null;
  if (url.pathname === location.pathname && url.search === location.search) return null;
  return `${url.pathname}${url.search}`;
};
