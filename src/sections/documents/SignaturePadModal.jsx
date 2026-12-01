import React, { useEffect, useRef, useState } from "react";
import { Modal, Spinner } from "react-bootstrap";
import api from "../../redux/api";
import { parseApiError } from "../../utils/apiHelpers";
import { signatureFileProblem, toSignatureFields } from "./signing";

const WIDTH = 600;
const HEIGHT = 200;

// The signature pad (documents design §10.1, D14, D24): drawn once, the first
// time a signature is needed, then never redrawn by its owner. A transparent
// PNG, drawn with the mouse, a pen or a finger, posted to POST /me/signature.
//
// `onSaved()` is called when a signature now exists, which includes a 409
// (one was already saved, from the app say): the request it unblocks can then
// go through. `onHide()` is a cancel. `password` is the one typed for the mark
// that asked for the pad: storing a signature confirms the caller too.
const SignaturePadModal = ({ show, onHide, onSaved, password }) => {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const [hasInk, setHasInk] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const context = () => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0b1f4b";
    }
    return ctx;
  };

  const clear = () => {
    context()?.clearRect(0, 0, WIDTH, HEIGHT);
    setHasInk(false);
    setError(null);
  };

  useEffect(() => {
    if (show) {
      setSaving(false);
      setError(null);
      setHasInk(false);
      // The canvas mounts with the modal; clear it on the next frame.
      requestAnimationFrame(() => context()?.clearRect(0, 0, WIDTH, HEIGHT));
    }
  }, [show]);

  // Pointer position in canvas pixels, whatever size CSS draws it at.
  const point = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * WIDTH) / rect.width,
      y: ((event.clientY - rect.top) * HEIGHT) / rect.height,
    };
  };

  const start = (event) => {
    if (saving) return;
    event.preventDefault();
    canvasRef.current.setPointerCapture?.(event.pointerId);
    drawing.current = true;
    const ctx = context();
    const { x, y } = point(event);
    ctx.beginPath();
    ctx.moveTo(x, y);
    // A dot for a single tap.
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
    setHasInk(true);
  };

  const move = (event) => {
    if (!drawing.current) return;
    event.preventDefault();
    const ctx = context();
    const { x, y } = point(event);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const end = () => {
    drawing.current = false;
  };

  const save = async () => {
    if (saving) return;
    if (!hasInk) {
      setError("ارسم توقيعك أولاً.");
      return;
    }
    setSaving(true);
    setError(null);

    const blob = await new Promise((resolve) => canvasRef.current.toBlob(resolve, "image/png"));
    const problem = signatureFileProblem({ type: blob?.type ?? "", size: blob?.size ?? 0 });
    if (problem) {
      setError(problem);
      setSaving(false);
      return;
    }

    const form = new FormData();
    form.append("signature", blob, "signature.png");
    toSignatureFields(password).forEach(([key, value]) => form.append(key, value));

    try {
      await api.post("/me/signature", form, { headers: { "Content-Type": "multipart/form-data" } });
      onSaved();
    } catch (e) {
      const parsed = parseApiError(e);
      if (parsed.status === 409) {
        onSaved();
        return;
      }
      setError(parsed.errors ? Object.values(parsed.errors)[0][0] : parsed.message);
      setSaving(false);
    }
  };

  return (
    <Modal show={show} onHide={saving ? undefined : onHide} centered backdrop="static" keyboard={false} size="lg">
      <Modal.Header closeButton={!saving}>
        <Modal.Title as="h6">ارسم توقيعك</Modal.Title>
      </Modal.Header>
      <Modal.Body className="d-flex flex-column gap-3">
        <p className="mb-0 text-muted">
          يُرسم التوقيع مرة واحدة ولا يمكن تغييره بعد حفظه. لحذفه راجع مدير النظام.
        </p>
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          aria-label="لوحة رسم التوقيع"
          className="signature-pad"
          style={{ width: "100%", aspectRatio: `${WIDTH} / ${HEIGHT}`, touchAction: "none" }}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerLeave={end}
          onPointerCancel={end}
        />
        {error && (
          <div className="text-danger small" role="alert">
            {error}
          </div>
        )}
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
            {saving ? <Spinner animation="border" size="sm" /> : "حفظ التوقيع"}
          </button>
          <button type="button" className="btn btn-light" onClick={clear} disabled={saving}>
            مسح
          </button>
          <button type="button" className="btn btn-light ms-auto" onClick={onHide} disabled={saving}>
            إلغاء
          </button>
        </div>
      </Modal.Body>
    </Modal>
  );
};

export default SignaturePadModal;
