// What is said of one administrative request (API doc §24.4). Pure.
import { reassignableSteps } from "../../approvals/approvalView.js";

const EMPTY = "فارغ";
const PHONES = ["phone", "phone_secondary"];

const said = (shown) => shown.label ?? EMPTY;

/**
 * The fields asked for, before and after. `now` is there only where HR has
 * changed the record since the request was sent.
 */
export const changeLines = (changes) =>
  (changes ?? []).map(({ field, label, from, to, now, moved }) => ({
    field,
    label,
    from: said(from),
    to: said(to),
    now: moved ? said(now) : null,
    ltr: PHONES.includes(field),
  }));

/** What this reader may do with it now: the server's answer, in button order. */
export const actsOf = ({ can, approval }) =>
  [
    can.decide && "approve",
    can.decide && "reject",
    reassignableSteps(approval).length > 0 && "reassign",
    can.withdraw && "withdraw",
  ].filter(Boolean);

const WITHDRAWN = 4;

/** What the date it ended is called, by its state's value. */
export const endLabel = (state) => (state === WITHDRAWN ? "سُحب في" : "قُرّر في");
