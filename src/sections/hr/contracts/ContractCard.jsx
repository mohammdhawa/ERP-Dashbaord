import OpinionView from "./OpinionView";

// One contract on the record. What the server left out for this reader, the
// copy's paper, the note, the opinion, is not mentioned at all. `onAct(name)`
// is null for whoever may not change it.
const ContractCard = ({ contract, today, onView, onAct, canCopy }) => {
  const { kind, starts_on, ends_on, counts_until, has_copy, copy, note, opinion } = contract;
  const cutShort = counts_until !== null && counts_until !== ends_on;
  const about = `${kind.label} ${starts_on}`;
  const button = (name, label, variant = "light") => (
    <button type="button" className={`btn btn-sm btn-${variant}`} onClick={() => onAct(name)} aria-label={`${label} — ${about}`}>
      {label}
    </button>
  );

  return (
    <div className="border rounded p-3">
      <div className="d-flex flex-wrap justify-content-between gap-2">
        <div>
          <div className="fw-medium">{kind.label}</div>
          <div>
            من <bdi dir="ltr">{starts_on}</bdi>{" "}
            {ends_on ? (
              <>
                إلى <bdi dir="ltr">{ends_on}</bdi>
              </>
            ) : (
              "بلا تاريخ نهاية"
            )}
          </div>
          {cutShort && (
            <div className="small text-muted">
              {counts_until < today ? "انتهى" : "ينتهي"} فعلياً في <bdi dir="ltr">{counts_until}</bdi> لبدء العقد التالي.
            </div>
          )}
          {!has_copy && <div className="small text-danger">بلا نسخة موقعة</div>}
        </div>
        <div className="d-flex flex-wrap align-items-start gap-1">
          {copy && (
            <button type="button" className="btn btn-sm btn-light" onClick={onView} aria-label={`عرض النسخة — ${about}`}>
              عرض النسخة
            </button>
          )}
          {onAct && (
            <>
              {canCopy && button("copy", has_copy ? "تغيير النسخة" : "إرفاق نسخة")}
              {button("edit", "تعديل")}
              {button("remove", "حذف", "danger-light")}
            </>
          )}
        </div>
      </div>
      {note && (
        <div className="mt-2 text-break" style={{ whiteSpace: "pre-line" }}>
          <span className="text-muted">ملاحظة الموارد البشرية: </span>
          {note}
        </div>
      )}
      {opinion && (
        <div className="mt-2">
          <div className="small text-muted">رأي المدير في التجديد</div>
          <OpinionView opinion={opinion} />
        </div>
      )}
    </div>
  );
};

export default ContractCard;
