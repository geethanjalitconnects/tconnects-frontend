// Round profile-photo cropper: drag to move, slider (or mouse wheel) to zoom, then save.
// Returns a square 512×512 JPEG; the site always shows it in a circle.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./FormExtras.css";

const VIEW = 280; // size of the round crop window, px
const OUT = 512; // size of the saved image, px

export default function AvatarCropper({ file, onCancel, onDone, busy = false }) {
  const [img, setImg] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 }); // image top-left inside the window
  const drag = useRef(null);
  const url = useRef(null);

  useEffect(() => {
    url.current = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      setImg(im);
      const s = VIEW / Math.min(im.naturalWidth, im.naturalHeight);
      setPos({ x: (VIEW - im.naturalWidth * s) / 2, y: (VIEW - im.naturalHeight * s) / 2 });
    };
    im.src = url.current;
    const onKey = (e) => e.key === "Escape" && !busy && onCancel();
    document.addEventListener("keydown", onKey);
    return () => { URL.revokeObjectURL(url.current); document.removeEventListener("keydown", onKey); };
  }, [file]); // eslint-disable-line react-hooks/exhaustive-deps

  const base = img ? VIEW / Math.min(img.naturalWidth, img.naturalHeight) : 1;
  const scale = base * zoom;
  const w = img ? img.naturalWidth * scale : 0;
  const h = img ? img.naturalHeight * scale : 0;
  const clamp = (p, sw = w, sh = h) => ({
    x: Math.min(0, Math.max(VIEW - sw, p.x)),
    y: Math.min(0, Math.max(VIEW - sh, p.y)),
  });

  const setZoomKeepCentre = (z) => {
    z = Math.min(4, Math.max(1, z));
    if (!img) return setZoom(z);
    const ns = base * z;
    // keep the point under the window centre in place
    const cx = (VIEW / 2 - pos.x) / scale, cy = (VIEW / 2 - pos.y) / scale;
    setPos(clamp({ x: VIEW / 2 - cx * ns, y: VIEW / 2 - cy * ns }, img.naturalWidth * ns, img.naturalHeight * ns));
    setZoom(z);
  };

  const onDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: pos };
  };
  const onMove = (e) => {
    if (!drag.current) return;
    const d = drag.current;
    setPos(clamp({ x: d.start.x + e.clientX - d.x, y: d.start.y + e.clientY - d.y }));
  };
  const onUp = () => { drag.current = null; };

  const save = () => {
    if (!img) return;
    const c = document.createElement("canvas");
    c.width = OUT; c.height = OUT;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, OUT, OUT);
    const size = VIEW / scale;
    ctx.drawImage(img, -pos.x / scale, -pos.y / scale, size, size, 0, 0, OUT, OUT);
    c.toBlob((blob) => blob && onDone(new File([blob], "profile.jpg", { type: "image/jpeg" })), "image/jpeg", 0.9);
  };

  return createPortal(
    <div className="fx-crop-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
      <div className="fx-crop" role="dialog" aria-modal="true" aria-labelledby="fx-crop-title">
        <h3 id="fx-crop-title">Crop your photo</h3>
        <p>Drag to position your face in the circle, and zoom if needed.</p>
        <div className="fx-crop-view" style={{ width: VIEW, height: VIEW }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          onWheel={(e) => setZoomKeepCentre(zoom - e.deltaY * 0.0015)}>
          {img ? (
            <img src={url.current} alt="" draggable={false}
              style={{ width: w, height: h, transform: `translate(${pos.x}px, ${pos.y}px)` }} />
          ) : <div className="fx-crop-loading">Loading…</div>}
          <div className="fx-crop-mask" aria-hidden="true" />
        </div>
        <div className="fx-crop-zoom">
          <i className="bi bi-zoom-out" aria-hidden="true" />
          <input type="range" min="1" max="4" step="0.01" value={zoom} aria-label="Zoom"
            onChange={(e) => setZoomKeepCentre(Number(e.target.value))} />
          <i className="bi bi-zoom-in" aria-hidden="true" />
        </div>
        <div className="fx-crop-actions">
          <button type="button" className="fx-btn ghost" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className="fx-btn primary" onClick={save} disabled={!img || busy}>
            {busy ? "Saving…" : "Save photo"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
