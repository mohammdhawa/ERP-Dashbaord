import { useEffect, useMemo, useRef, useState } from "react";
import AsyncSelect from "react-select/async";
import api from "../../redux/api";
import { MAX_COLLABORATORS } from "../../data/taskEnums";
import { parseApiError } from "../../utils/apiHelpers";
import { latestOnly } from "./latestOnly";

const SEARCH_DELAY_MS = 300;
const MIN_SEARCH = 2;
const TOO_SHORT = "اكتب حرفين على الأقل للبحث.";

const toOption = (person) => ({
  value: person.id,
  label: [person.full_name, person.employee_number, person.department?.name].filter(Boolean).join(" — "),
  person,
});

// Collaborators from any unit, found by name or number (§22.2, Q18): the
// company's people are never listed whole. `value` is a list of people;
// `excludeIds` are left out of what is found (the assignee: the server refuses
// them as a collaborator).
const CollaboratorPicker = ({ value, onChange, inputId, isDisabled = false, excludeIds = [] }) => {
  const [error, setError] = useState(null);
  const timer = useRef(null);
  const release = useRef(null);

  const search = useMemo(
    () =>
      latestOnly(async (text) => {
        const response = await api.get("/tasks/collaborators/search", { params: { search: text } });
        return response.data.data || [];
      }),
    []
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  const loadOptions = (input) => {
    clearTimeout(timer.current);
    release.current?.([]); // the overtaken pause answers too, so nothing hangs
    const text = input.trim();
    if (text.length < MIN_SEARCH) return Promise.resolve([]);

    return new Promise((resolve) => {
      release.current = resolve;
      timer.current = setTimeout(async () => {
        try {
          const people = await search(text);
          if (people !== undefined) setError(null);
          const taken = new Set([...value.map((p) => p.id), ...excludeIds.map(Number)]);
          resolve((people ?? []).filter((p) => !taken.has(p.id)).map(toOption));
        } catch (err) {
          setError(parseApiError(err).message);
          resolve([]);
        }
      }, SEARCH_DELAY_MS);
    });
  };

  return (
    <>
      <AsyncSelect
        inputId={inputId}
        classNamePrefix="Select2"
        isMulti
        isRtl
        isClearable={false}
        value={value.map(toOption)}
        loadOptions={loadOptions}
        onChange={(options) => onChange((options ?? []).map((o) => o.person))}
        isOptionDisabled={() => value.length >= MAX_COLLABORATORS}
        isDisabled={isDisabled}
        placeholder="ابحث بالاسم أو الرقم الوظيفي"
        noOptionsMessage={({ inputValue }) => (inputValue.trim().length < MIN_SEARCH ? TOO_SHORT : "لا توجد نتائج")}
        loadingMessage={() => "جارٍ البحث..."}
        menuPosition="fixed"
      />
      {error && (
        <div className="text-danger small mt-1" role="alert">
          {error}
        </div>
      )}
    </>
  );
};

export default CollaboratorPicker;
