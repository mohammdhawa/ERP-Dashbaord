// What someone's file offers about the end of their service (API doc §8.10).
// The permission goes by unit, and the client does not see its reach: the
// server's answer is what tells. Pure.
const LEFT = 3;
const APPROVED = 2;

/** One's own is not asked about: the server says it is not there. */
export const mayAsk = ({ held, ownEmployeeId, employeeId }) => held && ownEmployeeId !== employeeId;

/** `record` is the answer of /hr/employees/{id}/separations, or null. */
export const serviceActs = ({ status, record }) => ({
  end: Boolean(record) && status !== LEFT && !record.current,
  complete: Boolean(record?.completes),
  comeBack: Boolean(record?.return),
  open: record?.current ?? null,
  // Approved: the last day on their record is the true one.
  leaving: record?.current?.state?.value === APPROVED,
});

/** A second period is for whoever may open the file; the records, for HR. */
export const showsService = ({ periods, record }) => (periods?.length ?? 0) > 1 || (record?.records.length ?? 0) > 0;
