import React, { useEffect, useRef, useState } from "react";
import { Form, ListGroup, Spinner } from "react-bootstrap";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { templatePickerParams } from "./templatePayload";

const SEARCH_DELAY_MS = 300;

// Choosing a template (§20.15 «The pickers»): category chips with their counts,
// a name search, then the template read in full for its fields. The managers'
// form passes forEmployees={false}, HR's send screen true, so each category's
// count matches the list it opens. `onChange(template | null)`.
const TemplatePicker = ({ forEmployees, value, onChange }) => {
  const kind = forEmployees ? 1 : 0;
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [opening, setOpening] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/documents/template-categories", { params: { for_employees: kind } })
      .then((response) => setCategories(response.data.data || []))
      .catch((err) => setError(parseApiError(err).message));
  }, [kind]);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const seq = useRef(0);
  useEffect(() => {
    const mine = ++seq.current;
    setLoading(true);
    const params = templatePickerParams({ forEmployees: kind === 1, categoryId, query });
    setError(null);
    api
      .get("/documents/templates", { params })
      .then((response) => mine === seq.current && setTemplates(response.data.data || []))
      .catch((err) => mine === seq.current && setError(parseApiError(err).message))
      .finally(() => mine === seq.current && setLoading(false));
  }, [kind, categoryId, query]);

  const choose = async (template) => {
    setOpening(template.id);
    setError(null);
    try {
      const response = await api.get(`/documents/templates/${template.id}`);
      onChange(response.data.data);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setOpening(null);
    }
  };

  if (value) {
    return (
      <div className="d-flex align-items-center gap-2 border rounded p-2">
        <i className="ri-file-list-3-line"></i>
        <div className="flex-grow-1">
          <div className="fw-semibold">{value.name}</div>
          {value.category && <small className="text-muted">{value.category.name}</small>}
        </div>
        <button type="button" className="btn btn-sm btn-light" onClick={() => onChange(null)}>
          تغيير القالب
        </button>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-2">
      <div className="d-flex flex-wrap gap-1">
        <button
          type="button"
          className={`btn btn-sm ${categoryId === "" ? "btn-primary" : "btn-light"}`}
          onClick={() => setCategoryId("")}
        >
          الكل
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`btn btn-sm ${String(categoryId) === String(c.id) ? "btn-primary" : "btn-light"}`}
            onClick={() => setCategoryId(String(c.id))}
          >
            {c.name} <span className="badge bg-light text-muted">{c.templates_count}</span>
          </button>
        ))}
      </div>
      <Form.Control
        type="search"
        aria-label="ابحث باسم القالب"
        placeholder="ابحث باسم القالب"
        maxLength={200}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {error && (
        <div className="text-danger small" role="alert">
          {error}
        </div>
      )}
      {loading ? (
        <Spinner animation="border" size="sm" />
      ) : templates.length === 0 ? (
        <p className="text-muted small mb-0">لا توجد قوالب.</p>
      ) : (
        <ListGroup style={{ maxHeight: "16rem", overflowY: "auto" }}>
          {templates.map((t) => (
            <ListGroup.Item key={t.id} action onClick={() => choose(t)} disabled={opening !== null}>
              <div className="d-flex justify-content-between align-items-center">
                <span>{t.name}</span>
                {opening === t.id ? <Spinner animation="border" size="sm" /> : <small className="text-muted">{t.category?.name}</small>}
              </div>
              {t.description && <small className="text-muted d-block">{t.description}</small>}
            </ListGroup.Item>
          ))}
        </ListGroup>
      )}
    </div>
  );
};

export default TemplatePicker;
