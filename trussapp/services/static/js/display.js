"use strict";

const SVG_NS = "http://www.w3.org/2000/svg";
const SUPPORT_KINDS = ["pin", "roller_y", "roller_x"];
const SNAP_STEPS = [0.05, 0.1, 0.2, 0.25, 0.5, 1];
const MAJOR_STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
const MAX_SNAP_STEP = 1;
const BLANK_TEMPLATE_KEY = "__blank__";

const LOCAL_I18N = {
  vi: {
    "cad.snap": "Lưới",
    "cad.auto": "Tự động (≤ 1)",
    "cad.guides": "Gióng",
    "cad.polar": "Góc",
    "cad.off": "Tắt",
    "cad.fit": "Vừa khung",
    "cad.blank_space": "Mặt phẳng trống (Blank space)",
    "cad.blank_hint": "Chuột phải lên lưới để thêm nút, lực và liên kết",
    "cad.empty_title": "Mặt phẳng ({x}, {y})",
    "cad.add_point": "＋ Thêm nút tại ({x}, {y})",
    "cad.select_all": "⬚ Chọn tất cả (Ctrl+A)",
    "cad.reset_view": "⌖ Đặt lại góc nhìn",
    "cad.back_overview": "← Quay lại toàn cảnh",
    "cad.node_title": "Nút {id} ({x}, {y})",
    "cad.connect_member": "╱ Nối thanh từ nút này...",
    "cad.connect_hint": "Chọn nút hoặc điểm lưới để nối từ {id} (ESC / Chuột phải để hủy)",
    "cad.create_angle": "∠ Tạo thanh theo góc...",
    "cad.angle_hint": "Di chuột dọc tia {deg}° để bắt giao điểm hoặc lưới từ {id} (ESC / Chuột phải để hủy)",
    "cad.add_load": "↓ Thêm lực tại nút này...",
    "cad.edit_load": "✎ Sửa lực {id}",
    "cad.del_load": "✕ Xóa lực {id}",
    "cad.support_label": "Liên kết tại nút",
    "cad.del_support": "✕ Xóa liên kết ({id})",
    "cad.edit_point": "✎ Sửa tọa độ nút...",
    "cad.inspect_node": "🔍 Xem phân tích nút",
    "cad.del_node": "🗑 Xóa nút {id}",
    "cad.member_title": "Thanh {id} ({a} – {b})",
    "cad.inspect_member": "🔍 Xem phân tích thanh",
    "cad.material_label": "Vật liệu",
    "cad.del_member": "🗑 Xóa thanh {id}",
    "cad.sel_summary": "Đã chọn: {n} nút, {m} thanh",
    "cad.sel_title": "Cụm đang chọn ({n} nút, {m} thanh)",
    "cad.copy_interactive": "⧉ Sao chép đặt trên lưới (Ctrl+D)",
    "cad.copy_offset": "⧉ Sao chép theo khoảng cách (Δx, Δy)...",
    "cad.copy_hint": "Click điểm đặt bản sao (có thể đặt nhiều lần — ESC / Chuột phải để xong)",
    "cad.mirror_v": "⇋ Đối xứng trục đứng (X)",
    "cad.mirror_h": "⇕ Đối xứng trục ngang (Y)",
    "cad.mirror_2pt": "⟋ Đối xứng qua 2 điểm...",
    "cad.mirror_v_hint": "Click vị trí trục đứng X để đối xứng (ESC / Chuột phải để hủy)",
    "cad.mirror_h_hint": "Click vị trí trục ngang Y để đối xứng (ESC / Chuột phải để hủy)",
    "cad.mirror_2pt_1": "Click điểm thứ 1 của trục đối xứng",
    "cad.mirror_2pt_2": "Click điểm thứ 2 của trục đối xứng",
    "cad.del_selected": "🗑 Xóa cụm đang chọn",
    "cad.clear_sel": "Bỏ chọn",
    "cad.modal_add_load": "Thêm lực tại nút {id}",
    "cad.modal_edit_load": "Sửa lực {id} (nút {point})",
    "cad.modal_edit_point": "Sửa nút {id}",
    "cad.modal_copy_offset": "Sao chép cụm giàn theo (Δx, Δy)",
    "cad.modal_create_angle": "Tạo thanh theo góc từ nút {id}",
    "cad.angle_deg": "Góc θ (độ, ngược chiều kim đồng hồ từ +X)",
    "cad.angle_len": "Chiều dài L (để trống = kéo chuột trên tia góc)",
    "cad.angle_len_placeholder": "Để trống để kéo & snap...",
    "cad.cancel": "Hủy",
    "cad.save": "Lưu",
  },
  en: {
    "cad.snap": "Snap",
    "cad.auto": "Auto (≤ 1)",
    "cad.guides": "Guides",
    "cad.polar": "Polar",
    "cad.off": "Off",
    "cad.fit": "Fit",
    "cad.blank_space": "Blank space",
    "cad.blank_hint": "Right-click on the grid to add nodes, loads, and supports",
    "cad.empty_title": "Canvas ({x}, {y})",
    "cad.add_point": "＋ Add node at ({x}, {y})",
    "cad.select_all": "⬚ Select all (Ctrl+A)",
    "cad.reset_view": "⌖ Reset view",
    "cad.back_overview": "← Back to overview",
    "cad.node_title": "Node {id} ({x}, {y})",
    "cad.connect_member": "╱ Connect member from here...",
    "cad.connect_hint": "Click a node or grid point to connect from {id} (ESC / Right-click to cancel)",
    "cad.create_angle": "∠ Create member by angle...",
    "cad.angle_hint": "Move along {deg}° ray to snap to intersections or grid from {id} (ESC / Right-click to cancel)",
    "cad.add_load": "↓ Add load at node...",
    "cad.edit_load": "✎ Edit load {id}",
    "cad.del_load": "✕ Delete load {id}",
    "cad.support_label": "Support",
    "cad.del_support": "✕ Remove support ({id})",
    "cad.edit_point": "✎ Edit coordinates...",
    "cad.inspect_node": "🔍 Inspect joint",
    "cad.del_node": "🗑 Delete node {id}",
    "cad.member_title": "Member {id} ({a} – {b})",
    "cad.inspect_member": "🔍 Inspect member",
    "cad.material_label": "Material",
    "cad.del_member": "🗑 Delete member {id}",
    "cad.sel_summary": "Selected: {n} nodes, {m} members",
    "cad.sel_title": "Selection ({n} nodes, {m} members)",
    "cad.copy_interactive": "⧉ Copy & place on grid (Ctrl+D)",
    "cad.copy_offset": "⧉ Copy by offset (Δx, Δy)...",
    "cad.copy_hint": "Click to stamp copy on grid (repeat as needed — ESC / Right-click to finish)",
    "cad.mirror_v": "⇋ Mirror vertical axis (X)",
    "cad.mirror_h": "⇕ Mirror horizontal axis (Y)",
    "cad.mirror_2pt": "⟋ Mirror across 2-point line...",
    "cad.mirror_v_hint": "Click vertical mirror axis X (ESC / Right-click to cancel)",
    "cad.mirror_h_hint": "Click horizontal mirror axis Y (ESC / Right-click to cancel)",
    "cad.mirror_2pt_1": "Click 1st point of mirror axis",
    "cad.mirror_2pt_2": "Click 2nd point of mirror axis",
    "cad.del_selected": "🗑 Delete selected",
    "cad.clear_sel": "Clear selection",
    "cad.modal_add_load": "Add load at {id}",
    "cad.modal_edit_load": "Edit load {id} ({point})",
    "cad.modal_edit_point": "Edit node {id}",
    "cad.modal_copy_offset": "Copy selection by offset (Δx, Δy)",
    "cad.modal_create_angle": "Create member by angle from {id}",
    "cad.angle_deg": "Angle θ (deg, CCW from +X axis)",
    "cad.angle_len": "Length L (blank = pick along ray)",
    "cad.angle_len_placeholder": "Leave blank to pick & snap...",
    "cad.cancel": "Cancel",
    "cad.save": "Save",
  },
};


function stepDecimals(step) {
  const s = String(step);
  const idx = s.indexOf(".");
  return idx === -1 ? 0 : s.length - idx - 1;
}

function cleanZero(v) {
  return Object.is(v, -0) ? 0 : v;
}

function snapValue(v, step) {
  return cleanZero(Number((Math.round(v / step) * step).toFixed(stepDecimals(step))));
}

function roundCoord(v) {
  return cleanZero(Number(v.toFixed(6)));
}

function fmtNum(v, decimals = 2) {
  return String(cleanZero(Number(v.toFixed(decimals))));
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const ccw = (p1x, p1y, p2x, p2y, p3x, p3y) =>
    (p3y - p1y) * (p2x - p1x) - (p2y - p1y) * (p3x - p1x);
  const d1 = ccw(ax, ay, bx, by, cx, cy);
  const d2 = ccw(ax, ay, bx, by, dx, dy);
  const d3 = ccw(cx, cy, dx, dy, ax, ay);
  const d4 = ccw(cx, cy, dx, dy, bx, by);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
      ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  const onSeg = (px, py, qx, qy, rx, ry) =>
    Math.abs(ccw(px, py, qx, qy, rx, ry)) < 1e-9 &&
    rx >= Math.min(px, qx) - 1e-9 && rx <= Math.max(px, qx) + 1e-9 &&
    ry >= Math.min(py, qy) - 1e-9 && ry <= Math.max(py, qy) + 1e-9;
  return onSeg(ax, ay, bx, by, cx, cy) || onSeg(ax, ay, bx, by, dx, dy) ||
         onSeg(cx, cy, dx, dy, ax, ay) || onSeg(cx, cy, dx, dy, bx, by);
}

function segmentIntersectsRect(x1, y1, x2, y2, minX, minY, maxX, maxY) {
  const inside = (x, y) => x >= minX && x <= maxX && y >= minY && y <= maxY;
  if (inside(x1, y1) || inside(x2, y2)) return true;
  if (Math.max(x1, x2) < minX || Math.min(x1, x2) > maxX ||
      Math.max(y1, y2) < minY || Math.min(y1, y2) > maxY) return false;
  return segmentsIntersect(x1, y1, x2, y2, minX, minY, maxX, minY) ||
         segmentsIntersect(x1, y1, x2, y2, maxX, minY, maxX, maxY) ||
         segmentsIntersect(x1, y1, x2, y2, maxX, maxY, minX, maxY) ||
         segmentsIntersect(x1, y1, x2, y2, minX, maxY, minX, minY);
}

function reflectPoint(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-12) return { x: roundCoord(px), y: roundCoord(py) };
  const t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  const fx = x1 + t * dx, fy = y1 + t * dy;
  return { x: roundCoord(2 * fx - px), y: roundCoord(2 * fy - py) };
}

function normalizeDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

function angleDiffDeg(a, b) {
  const d = Math.abs(normalizeDeg(a) - normalizeDeg(b)) % 360;
  return d > 180 ? 360 - d : d;
}

function projectPointToAngleRay(px, py, ox, oy, angleRad) {
  const ux = Math.cos(angleRad);
  const uy = Math.sin(angleRad);
  const dx = px - ox;
  const dy = py - oy;
  const t = dx * ux + dy * uy;
  const x = ox + t * ux;
  const y = oy + t * uy;
  const dist = Math.hypot(px - x, py - y);
  return { x, y, t, dist };
}

function intersectAngleRayWithAxis(ox, oy, angleRad, axis, val) {
  const ux = Math.cos(angleRad);
  const uy = Math.sin(angleRad);
  if (axis === "v") {
    if (Math.abs(ux) < 1e-6) return null;
    const t = (val - ox) / ux;
    return { x: val, y: oy + t * uy, t };
  }
  if (axis === "h") {
    if (Math.abs(uy) < 1e-6) return null;
    const t = (val - oy) / uy;
    return { x: ox + t * ux, y: val, t };
  }
  return null;
}

function createPointByAngle(origin, angleDeg, length) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: roundCoord(origin.x + Math.cos(rad) * length),
    y: roundCoord(origin.y + Math.sin(rad) * length),
  };
}

function svgEl(name, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}
