import { Fragment, useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Card, Col, Row } from "react-bootstrap";
import { useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "../../components";
import StatePanel from "../../components/StatePanel";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { confirmDestructive, toastNotify } from "../../utils";
import { downloadFile, fetchBlobUrl } from "../../utils/fileDownload";
import { formatAbsolute } from "../system/auditFormat";

const base = import.meta.env.BASE_URL;

// One announcement (§21.2, §21.3): its text shown as text (never HTML), its
// images shown, its other files to download. The sender's side offers
// deleting; opening the recipient's side marks it read (the server's).
const AnnouncementView = ({ side }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const root = side === "sent" ? `/announcements/${id}` : `/me/announcements/${id}`;

  const [announcement, setAnnouncement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(root);
      setAnnouncement(response.data.data);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [root]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async () => {
    const ok = await confirmDestructive({
      action: "حذف الإعلان",
      subject: announcement.title,
      text: "يختفي الإعلان من قوائم جميع المستلمين.",
    });
    if (!ok) return;
    try {
      const response = await api.delete(`/announcements/${id}`);
      toastNotify(response.data.message, "success");
      navigate(`${base}announcements/sent`);
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    }
  };

  const download = async (file) => {
    try {
      await downloadFile(`${root}/attachments/${file.id}`, file.original_name);
    } catch (err) {
      toastNotify(parseApiError(err).message, "error");
    }
  };

  return (
    <Fragment>
      <Helmet>
        <title>{`الراقي ERP | ${announcement?.title || "إعلان"}`}</title>
      </Helmet>
      <PageHeader homepage={announcement?.title || "إعلان"} activepage="الإعلانات" page="إعلان" />
      <StatePanel loading={loading} error={error}>
        {announcement && (
          <Row>
            <Col xl={8}>
              <Card className="custom-card">
                <Card.Body className="d-flex flex-column gap-3">
                  <div className="d-flex align-items-start gap-2">
                    <h5 className="mb-0 flex-grow-1">{announcement.title}</h5>
                    {side === "sent" && announcement.can?.delete && (
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={remove}>
                        حذف
                      </button>
                    )}
                  </div>
                  <div className="small text-muted d-flex flex-wrap gap-3">
                    <span>{announcement.sender?.name}</span>
                    <span dir="ltr">{formatAbsolute(announcement.created_at)}</span>
                    {side === "sent" && (
                      <span>
                        {[announcement.audience?.label, announcement.unit?.name].filter(Boolean).join(" · ")} · المستلمون:{" "}
                        {announcement.recipients_count}
                      </span>
                    )}
                  </div>
                  <div style={{ whiteSpace: "pre-wrap" }}>{announcement.body}</div>

                  {announcement.attachments?.length > 0 && (
                    <div className="d-flex flex-column gap-2">
                      {announcement.attachments
                        .filter((a) => a.is_image)
                        .map((a) => (
                          <AnnouncementImage key={a.id} path={`${root}/attachments/${a.id}`} name={a.original_name} />
                        ))}
                      <ul className="list-unstyled mb-0">
                        {announcement.attachments
                          .filter((a) => !a.is_image)
                          .map((a) => (
                            <li key={a.id} className="d-flex align-items-center gap-2">
                              <i className="ri-attachment-2"></i>
                              <span className="text-break">{a.original_name}</span>
                              <button type="button" className="btn btn-link btn-sm p-0 ms-auto" onClick={() => download(a)}>
                                تنزيل
                              </button>
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
        )}
      </StatePanel>
    </Fragment>
  );
};

const AnnouncementImage = ({ path, name }) => {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let alive = true;
    let objectUrl = null;
    fetchBlobUrl(path)
      .then((result) => {
        objectUrl = result.url;
        if (alive) setUrl(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);

  return url ? <img src={url} alt={name} style={{ maxWidth: "100%", borderRadius: "0.25rem" }} /> : null;
};

export default AnnouncementView;
