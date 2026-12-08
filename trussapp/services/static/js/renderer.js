"use strict";

class Renderer {
  constructor(svg, callbacks) {
    this.svg = svg;
    this.readOnly = !callbacks;
    this.cb = callbacks || {};
    this.scene = null;
    this.truss = null;

    this.scale = 50;
    this.baseScale = 50;
    this.tx = 0;
    this.ty = 0;
    this.hasCamera = false;
    this.lastW = 0;
    this.lastH = 0;

    this.fixedSnap = null;
    this.guidesEnabled = true;
    this.polarStep = 15;
    this.smartGuides = [];
    this.pointer = null;
    this.selection = { nodes: new Set(), members: new Set() };

    this.toolMode = null;
    this.spaceDown = false;
    this.panState = null;
    this.boxSelect = null;
    this.dragState = null;
    this.suppressClick = false;

    this.dirtyMain = false;
    this.dirtyOverlay = false;
    this.rafId = 0;

    this.gridLayer = svgEl("g", { class: "layer-grid" }, svg);
    this.sceneLayer = svgEl("g", { class: "layer-scene" }, svg);
    this.overlayLayer = svgEl("g", { class: "layer-overlay" }, svg);

    this.bindEvents();
    new ResizeObserver(() => this.handleResize()).observe(svg);
  }

  sx(x) { return this.tx + x * this.scale; }
  sy(y) { return this.ty - y * this.scale; }
  wx(px) { return (px - this.tx) / this.scale; }
  wy(py) { return (this.ty - py) / this.scale; }
  isOverview() { return !this.scene || this.scene.mode === "overview"; }

  getSnapStep() {
    if (this.fixedSnap !== null) return Math.min(MAX_SNAP_STEP, this.fixedSnap);
    for (const s of SNAP_STEPS) {
      if (s * this.scale >= 22) return s;
    }
    return MAX_SNAP_STEP;
  }

  setSnapStep(val) {
    this.fixedSnap = val === "auto" ? null : Math.min(MAX_SNAP_STEP, Number(val));
    this.scheduleDraw(true, true);
  }

  setGuidesEnabled(enabled) {
    this.guidesEnabled = enabled;
    if (!enabled) this.smartGuides = [];
    this.scheduleDraw(false, true);
  }

  setPolarStep(val) {
    this.polarStep = Math.max(0, Number(val) || 0);
    if (this.pointer) this.updatePointer(this.pointer.mx, this.pointer.my);
    this.scheduleDraw(false, true);
  }

  setTruss(truss) {
    this.truss = truss;
    const ptIds = new Set((truss?.points || []).map((p) => p.id));
    const mbIds = new Set((truss?.members || []).map((m) => m.id));
    let changed = false;
    for (const id of [...this.selection.nodes]) {
      if (!ptIds.has(id)) { this.selection.nodes.delete(id); changed = true; }
    }
    for (const id of [...this.selection.members]) {
      if (!mbIds.has(id)) { this.selection.members.delete(id); changed = true; }
    }
    if (changed) this.cb.onSelectionChange?.(this.selection);
  }

  setSelection(nodes, members) {
    this.selection.nodes = new Set(nodes);
    this.selection.members = new Set(members);
    this.cb.onSelectionChange?.(this.selection);
    this.scheduleDraw(false, true);
  }

  clearSelection() {
    if (!this.selection.nodes.size && !this.selection.members.size) return;
    this.selection.nodes.clear();
    this.selection.members.clear();
    this.cb.onSelectionChange?.(this.selection);
    this.scheduleDraw(false, true);
  }

  setToolMode(mode) {
    this.toolMode = mode;
    this.smartGuides = [];
    if (this.pointer) this.updatePointer(this.pointer.mx, this.pointer.my);
    this.scheduleDraw(false, true);
  }

  show(scene, { fit = false } = {}) {
    if (!scene) {
      this.scene = null;
      this.scheduleDraw(true, true);
      return;
    }
    const modeChanged = !this.scene || this.scene.mode !== scene.mode;
    this.scene = scene;
    if (fit || !this.hasCamera || modeChanged) {
      this.fitBounds();
    } else {
      this.scheduleDraw(true, true);
    }
  }

  fitBounds() {
    if (!this.scene) return;
    const W = this.svg.clientWidth || 800;
    const H = this.svg.clientHeight || 500;
    this.lastW = W;
    this.lastH = H;

    const overview = this.scene.mode === "overview";
    const hasPoints = (this.truss?.points?.length || 0) > 0;
    let [xmin, ymin, xmax, ymax] =
      overview && !hasPoints && !this.readOnly ? [-1, -1, 10, 6] : (this.scene.bounds || [-1, -1, 10, 6]);

    let spanX = xmax - xmin;
    let spanY = ymax - ymin;
    if (spanX < 1e-3 && spanY < 1e-3) {
      xmin -= 5; xmax += 5;
      ymin -= 3; ymax += 3;
      spanX = 10; spanY = 6;
    } else if (spanX < 1e-3) {
      const half = Math.max(2, spanY * 0.35);
      xmin -= half; xmax += half;
      spanX = xmax - xmin;
    } else if (spanY < 1e-3) {
      const half = Math.max(2, spanX * 0.35);
      ymin -= half; ymax += half;
      spanY = ymax - ymin;
    }

    const padX = overview ? 95 : 150;
    const padY = overview ? 70 : 80;
    this.scale = Math.max(1e-6, Math.min((W - 2 * padX) / spanX, (H - 2 * padY) / spanY));
    this.baseScale = this.scale;
    this.tx = W / 2 - ((xmin + xmax) / 2) * this.scale;
    this.ty = H / 2 + ((ymin + ymax) / 2) * this.scale;
    this.hasCamera = true;
    this.notifyZoom();
    this.scheduleDraw(true, true);
  }

  zoomAt(mx, my, factor) {
    const minScale = Math.max(1e-4, this.baseScale * 0.08);
    const maxScale = Math.max(2000, this.baseScale * 40);
    const nextScale = Math.max(minScale, Math.min(maxScale, this.scale * factor));
    if (nextScale === this.scale) return;
    const worldX = this.wx(mx);
    const worldY = this.wy(my);
    this.scale = nextScale;
    this.tx = mx - worldX * this.scale;
    this.ty = my + worldY * this.scale;
    this.notifyZoom();
    if (this.pointer) this.updatePointer(mx, my);
    this.scheduleDraw(true, true);
  }

  zoomBy(factor) {
    const W = this.svg.clientWidth || 800;
    const H = this.svg.clientHeight || 500;
    this.zoomAt(W / 2, H / 2, factor);
  }

  notifyZoom() {
    this.cb.onZoomChange?.(Math.round((this.scale / this.baseScale) * 100));
  }

  handleResize() {
    if (!this.scene) return;
    const W = this.svg.clientWidth || 800;
    const H = this.svg.clientHeight || 500;
    if (!this.hasCamera || !this.isOverview()) {
      this.fitBounds();
      return;
    }
    if (this.lastW && this.lastH) {
      this.tx += (W - this.lastW) / 2;
      this.ty += (H - this.lastH) / 2;
    }
    this.lastW = W;
    this.lastH = H;
    this.scheduleDraw(true, true);
  }

  localCoords(e) {
    const r = this.svg.getBoundingClientRect();
    return { mx: e.clientX - r.left, my: e.clientY - r.top };
  }

  findPointAt(mx, my, radius = 14, excludeIds = null) {
    const pts = this.truss?.points || [];
    let best = null, bestD = radius;
    for (const p of pts) {
      if (p.x == null || p.y == null || excludeIds?.has(p.id)) continue;
      const d = Math.hypot(mx - this.sx(p.x), my - this.sy(p.y));
      if (d <= bestD) { bestD = d; best = p; }
    }
    return best;
  }

  findMemberAt(mx, my, tol = 10) {
    const pts = new Map((this.truss?.points || []).map((p) => [p.id, p]));
    let best = null, bestD = tol;
    for (const m of this.truss?.members || []) {
      const a = pts.get(m.start_point), b = pts.get(m.end_point);
      if (!a || !b) continue;
      const d = distToSegment(mx, my, this.sx(a.x), this.sy(a.y), this.sx(b.x), this.sy(b.y));
      if (d <= bestD) { bestD = d; best = m; }
    }
    return best;
  }

  hitTest(mx, my, domTarget) {
    if (!this.isOverview()) return { kind: "non_overview" };

    const domHit = domTarget?.closest?.("[data-kind]");
    if (domHit?.dataset.kind === "joint") {
      const p = (this.truss?.points || []).find((pt) => pt.id === domHit.dataset.id);
      if (p) return { kind: "joint", id: p.id, point: p };
    }
    const nearPt = this.findPointAt(mx, my, 14);
    if (nearPt) return { kind: "joint", id: nearPt.id, point: nearPt };

    if (domHit?.dataset.kind === "member") {
      const m = (this.truss?.members || []).find((mb) => mb.id === domHit.dataset.id);
      if (m) return { kind: "member", id: m.id, member: m };
    }
    const nearMb = this.findMemberAt(mx, my, 10);
    if (nearMb) return { kind: "member", id: nearMb.id, member: nearMb };

    const { wx, wy } = this.computeSnapAndGuides(this.wx(mx), this.wy(my), mx, my, null, false);
    return { kind: "empty", x: wx, y: wy };
  }

  getToolOrigin() {
    if (!this.toolMode) return null;
    if (this.toolMode.type === "connect" || this.toolMode.type === "angle") {
      const p = (this.truss?.points || []).find((pt) => pt.id === this.toolMode.fromId);
      if (!p) return null;
      return {
        x: p.x,
        y: p.y,
        id: p.id,
        lockedAngleDeg: this.toolMode.type === "angle" ? this.toolMode.angleDeg : null,
      };
    }
    if (this.toolMode.type === "mirror" && this.toolMode.axisMode === "two_point" && this.toolMode.p1) {
      return { x: this.toolMode.p1.x, y: this.toolMode.p1.y, id: null, lockedAngleDeg: null };
    }
    return null;
  }

  computeSnapAndGuides(rawWx, rawWy, mx, my, excludeIds = null, allowNodeSnap = true, origin = null) {
    const step = this.getSnapStep();
    const isLockedAngle = origin && Number.isFinite(origin.lockedAngleDeg);

    // 1. Direct node snap (always allowed when unlocked; when angle-locked, only if the node lies on the locked ray)
    let nearPt = allowNodeSnap && this.isOverview()
      ? this.findPointAt(mx, my, 14, excludeIds)
      : null;

    if (nearPt && isLockedAngle) {
      const dx = nearPt.x - origin.x;
      const dy = nearPt.y - origin.y;
      const dist = Math.hypot(dx, dy);
      const ptDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (dist < 1e-6 || angleDiffDeg(ptDeg, origin.lockedAngleDeg) > 0.35) {
        nearPt = null;
      }
    }

    if (nearPt) {
      const guides = this.collectGuidesAt(nearPt.x, nearPt.y, excludeIds, nearPt.id);
      if (origin && (Math.abs(nearPt.x - origin.x) > 1e-6 || Math.abs(nearPt.y - origin.y) > 1e-6)) {
        const ang = (Math.atan2(nearPt.y - origin.y, nearPt.x - origin.x) * 180) / Math.PI;
        const normDeg = normalizeDeg(ang);
        const showAngle = isLockedAngle ||
          (this.polarStep > 0 && angleDiffDeg(normDeg, Math.round(normDeg / this.polarStep) * this.polarStep) < 0.25);
        if (showAngle) {
          const dispDeg = isLockedAngle ? normalizeDeg(origin.lockedAngleDeg) : normDeg;
          guides.push({
            axis: "angle",
            origin,
            angleRad: (dispDeg * Math.PI) / 180,
            angleDeg: dispDeg,
            target: { x: nearPt.x, y: nearPt.y },
            length: Math.hypot(nearPt.x - origin.x, nearPt.y - origin.y),
            locked: Boolean(isLockedAngle),
            snappedToIntersection: false,
          });
        }
      }
      return { wx: nearPt.x, wy: nearPt.y, snapNodeId: nearPt.id, guides };
    }

    let wx = snapValue(rawWx, step);
    let wy = snapValue(rawWy, step);
    let guides = [];

    if ((this.guidesEnabled || isLockedAngle) && this.isOverview()) {
      const tolWorld = 8 / this.scale;
      let bestDx = tolWorld, alignX = null;
      let bestDy = tolWorld, alignY = null;

      for (const p of this.truss?.points || []) {
        if (excludeIds?.has(p.id)) continue;
        const dx = Math.abs(rawWx - p.x);
        if (dx <= bestDx) { bestDx = dx; alignX = p.x; }
        const dy = Math.abs(rawWy - p.y);
        if (dy <= bestDy) { bestDy = dy; alignY = p.y; }
      }

      let bestAngle = null;
      if (isLockedAngle) {
        const angleDeg = normalizeDeg(origin.lockedAngleDeg);
        const angleRad = (angleDeg * Math.PI) / 180;
        const proj = projectPointToAngleRay(rawWx, rawWy, origin.x, origin.y, angleRad);
        bestAngle = { angleRad, angleDeg, proj, locked: true };
      } else if (origin && this.polarStep > 0 && Math.hypot(rawWx - origin.x, rawWy - origin.y) > 1e-4) {
        const rawAngleDeg = (Math.atan2(rawWy - origin.y, rawWx - origin.x) * 180) / Math.PI;
        const snappedDeg = Math.round(rawAngleDeg / this.polarStep) * this.polarStep;
        const angleRad = (snappedDeg * Math.PI) / 180;
        const proj = projectPointToAngleRay(rawWx, rawWy, origin.x, origin.y, angleRad);
        if (proj.dist <= tolWorld && proj.t > 0) {
          bestAngle = {
            angleRad,
            angleDeg: normalizeDeg(snappedDeg),
            proj,
            locked: false,
          };
        }
      }

      if (bestAngle) {
        
        let bestInter = null;
        let bestInterDist = tolWorld * 1.5;

        for (const p of this.truss?.points || []) {
          if (excludeIds?.has(p.id) || p.id === origin.id) continue;

          const ix = intersectAngleRayWithAxis(origin.x, origin.y, bestAngle.angleRad, "v", p.x);
          if (ix && ix.t > 0) {
            const d = Math.hypot(rawWx - ix.x, rawWy - ix.y);
            if (d <= bestInterDist) {
              bestInterDist = d;
              bestInter = { x: ix.x, y: ix.y, forceV: true, forceH: false };
            }
          }

          const iy = intersectAngleRayWithAxis(origin.x, origin.y, bestAngle.angleRad, "h", p.y);
          if (iy && iy.t > 0) {
            const d = Math.hypot(rawWx - iy.x, rawWy - iy.y);
            if (d <= bestInterDist) {
              bestInterDist = d;
              bestInter = { x: iy.x, y: iy.y, forceV: false, forceH: true };
            }
          }
        }

        let snappedToIntersection = false;
        if (bestInter) {
          wx = roundCoord(bestInter.x);
          wy = roundCoord(bestInter.y);
          snappedToIntersection = true;
          guides = this.collectGuidesAt(wx, wy, excludeIds, null, bestInter.forceV, bestInter.forceH);
        } else {

          const rawLen = Math.max(step, bestAngle.proj.t);
          const snappedLen = Math.max(step, snapValue(rawLen, step));
          wx = roundCoord(origin.x + Math.cos(bestAngle.angleRad) * snappedLen);
          wy = roundCoord(origin.y + Math.sin(bestAngle.angleRad) * snappedLen);
          guides = this.collectGuidesAt(wx, wy, excludeIds, null, false, false);
        }

        guides.push({
          axis: "angle",
          origin,
          angleRad: bestAngle.angleRad,
          angleDeg: bestAngle.angleDeg,
          target: { x: wx, y: wy },
          length: Math.hypot(wx - origin.x, wy - origin.y),
          locked: bestAngle.locked,
          snappedToIntersection,
        });
      } else {
        if (alignX !== null) wx = alignX;
        if (alignY !== null) wy = alignY;
        guides = this.collectGuidesAt(wx, wy, excludeIds, null, alignX !== null, alignY !== null);
      }
    }

    return { wx, wy, snapNodeId: null, guides };
  }

  collectGuidesAt(wx, wy, excludeIds = null, selfId = null, forceV = true, forceH = true) {
    if (!this.guidesEnabled) return [];
    const pts = (this.truss?.points || []).filter(
      (p) => !excludeIds?.has(p.id) && p.id !== selfId
    );
    const guides = [];
    const eps = 1e-6;

    if (forceV) {
      const vAnchors = pts.filter((p) => Math.abs(p.x - wx) < eps);
      if (vAnchors.length) {
        guides.push({
          axis: "v",
          val: wx,
          anchors: vAnchors.map((p) => ({ x: p.x, y: p.y, id: p.id })),
          target: { x: wx, y: wy },
        });
      }
    }
    if (forceH) {
      const hAnchors = pts.filter((p) => Math.abs(p.y - wy) < eps);
      if (hAnchors.length) {
        guides.push({
          axis: "h",
          val: wy,
          anchors: hAnchors.map((p) => ({ x: p.x, y: p.y, id: p.id })),
          target: { x: wx, y: wy },
        });
      }
    }
    return guides;
  }

  updatePointer(mx, my) {
    const origin = this.getToolOrigin();
    const res = this.computeSnapAndGuides(this.wx(mx), this.wy(my), mx, my, null, true, origin);
    this.pointer = { mx, my, wx: res.wx, wy: res.wy, snapNodeId: res.snapNodeId };
    this.smartGuides = res.guides;
    this.cb.onPointerMove?.(res.wx, res.wy, this.getSnapStep());
  }

  bindEvents() {
    const svg = this.svg;

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && !e.repeat && !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
        this.spaceDown = true;
        if (!this.panState) svg.classList.add("pan-ready");
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") {
        this.spaceDown = false;
        svg.classList.remove("pan-ready");
      }
    });

    svg.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.cb.onInteractStart?.();
      const { mx, my } = this.localCoords(e);
      const factor = Math.exp(-e.deltaY * 0.0014);
      this.zoomAt(mx, my, factor);
    }, { passive: false });

    svg.addEventListener("mousedown", (e) => {
      if (e.button === 2) return;
      this.cb.onInteractStart?.();
      const { mx, my } = this.localCoords(e);

      if (e.button === 1 || (e.button === 0 && (this.spaceDown || e.altKey))) {
        e.preventDefault();
        this.panState = { x: mx, y: my, moved: false };
        svg.classList.add("panning");
        return;
      }

      if (e.button !== 0 || this.readOnly) return;

      if (this.toolMode && this.isOverview()) {
        this.updatePointer(mx, my);
        this.cb.onToolPick?.(this.toolMode, this.pointer);
        this.suppressClick = true;
        return;
      }

      if (!this.isOverview()) return;

      const pt = this.findPointAt(mx, my, 14);
      if (pt) {
        const isGroup = this.selection.nodes.has(pt.id) && this.selection.nodes.size > 1;
        const movingIds = isGroup ? new Set(this.selection.nodes) : new Set([pt.id]);
        const origins = new Map();
        for (const p of this.truss?.points || []) {
          if (movingIds.has(p.id)) origins.set(p.id, { x: p.x, y: p.y });
        }
        this.dragState = {
          anchorId: pt.id,
          anchorOrigX: pt.x,
          anchorOrigY: pt.y,
          movingIds,
          origins,
          startMx: mx,
          startMy: my,
          dx: 0,
          dy: 0,
          moved: false,
        };
        return;
      }

      const mb = this.findMemberAt(mx, my, 10);
      if (mb) return;

      this.boxSelect = {
        x1: mx, y1: my, x2: mx, y2: my,
        additive: e.shiftKey,
        moved: false,
      };
    });

    window.addEventListener("mousemove", (e) => {
      const { mx, my } = this.localCoords(e);

      if (this.panState) {
        const dx = mx - this.panState.x;
        const dy = my - this.panState.y;
        if (!this.panState.moved && Math.hypot(dx, dy) > 3) {
          this.panState.moved = true;
          svg.classList.add("panning");
        }
        if (this.panState.moved) {
          this.tx += dx;
          this.ty += dy;
          this.panState.x = mx;
          this.panState.y = my;
          this.scheduleDraw(true, true);
        }
        return;
      }

      if (this.boxSelect) {
        this.boxSelect.x2 = mx;
        this.boxSelect.y2 = my;
        if (!this.boxSelect.moved && Math.hypot(mx - this.boxSelect.x1, my - this.boxSelect.y1) > 5) {
          this.boxSelect.moved = true;
        }
        this.scheduleDraw(false, true);
        return;
      }

      if (this.dragState) {
        const dist = Math.hypot(mx - this.dragState.startMx, my - this.dragState.startMy);
        if (!this.dragState.moved && dist > 5) {
          this.dragState.moved = true;
          svg.classList.add("dragging-node");
        }
        if (this.dragState.moved) {
          const dragOrigin = {
            x: this.dragState.anchorOrigX,
            y: this.dragState.anchorOrigY,
            id: this.dragState.anchorId,
            lockedAngleDeg: null,
          };
          const res = this.computeSnapAndGuides(
            this.wx(mx), this.wy(my), mx, my, this.dragState.movingIds, false, dragOrigin
          );
          this.dragState.dx = roundCoord(res.wx - this.dragState.anchorOrigX);
          this.dragState.dy = roundCoord(res.wy - this.dragState.anchorOrigY);
          this.smartGuides = res.guides;
          this.pointer = { mx, my, wx: res.wx, wy: res.wy, snapNodeId: null };
          this.cb.onPointerMove?.(res.wx, res.wy, this.getSnapStep());
          this.scheduleDraw(false, true);
        }
        return;
      }

      if (this.readOnly) return;
      const r = svg.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        this.updatePointer(mx, my);
        if (this.isOverview()) this.scheduleDraw(false, true);
      }
    });

    window.addEventListener("mouseup", () => {
      if (this.panState) {
        if (this.panState.moved) this.suppressClick = true;
        this.panState = null;
        svg.classList.remove("panning");
      }

      if (this.boxSelect) {
        const box = this.boxSelect;
        this.boxSelect = null;
        this.suppressClick = true;
        if (box.moved) {
          this.finishBoxSelect(box);
        } else if (!box.additive) {
          this.clearSelection();
        }
        this.scheduleDraw(false, true);
      }

      if (this.dragState) {
        const drag = this.dragState;
        this.dragState = null;
        this.smartGuides = [];
        svg.classList.remove("dragging-node");
        if (drag.moved && (Math.abs(drag.dx) > 1e-9 || Math.abs(drag.dy) > 1e-9)) {
          this.suppressClick = true;
          const updates = [];
          for (const [id, orig] of drag.origins.entries()) {
            updates.push({
              id,
              x: roundCoord(orig.x + drag.dx),
              y: roundCoord(orig.y + drag.dy),
            });
          }
          this.cb.onNodesMoved?.(updates);
        }
        this.scheduleDraw(false, true);
      }
    });

    svg.addEventListener("mouseleave", () => {
      if (!this.dragState && !this.boxSelect) {
        this.pointer = null;
        this.smartGuides = [];
        this.scheduleDraw(false, true);
      }
    });

    svg.addEventListener("click", (e) => {
      if (this.suppressClick) { this.suppressClick = false; return; }
      if (this.readOnly) return;
      const target = e.target.closest("[data-kind]");
      if (!target) return;

      if (e.shiftKey && this.isOverview()) {
        const kind = target.dataset.kind;
        const id = target.dataset.id;
        if (kind === "joint") {
          if (this.selection.nodes.has(id)) this.selection.nodes.delete(id);
          else this.selection.nodes.add(id);
        } else if (kind === "member") {
          if (this.selection.members.has(id)) this.selection.members.delete(id);
          else this.selection.members.add(id);
        }
        this.cb.onSelectionChange?.(this.selection);
        this.scheduleDraw(false, true);
        return;
      }

      this.cb.onSelect?.(target.dataset.kind, target.dataset.id);
    });

    svg.addEventListener("dblclick", (e) => {
      if (!e.target.closest("[data-kind]") && !this.toolMode) this.fitBounds();
    });

    svg.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (this.readOnly) return;
      if (this.toolMode) {
        this.cb.onCancelTool?.();
        return;
      }
      const { mx, my } = this.localCoords(e);
      const hit = this.hitTest(mx, my, e.target);
      this.cb.onContextMenu?.(hit, e.clientX, e.clientY);
    });
  }

  finishBoxSelect(box) {
    const isWindow = box.x2 >= box.x1;
    const minSx = Math.min(box.x1, box.x2);
    const maxSx = Math.max(box.x1, box.x2);
    const minSy = Math.min(box.y1, box.y2);
    const maxSy = Math.max(box.y1, box.y2);

    const nodes = box.additive ? new Set(this.selection.nodes) : new Set();
    const members = box.additive ? new Set(this.selection.members) : new Set();

    const insideNodeIds = new Set();
    const ptMap = new Map();
    for (const p of this.truss?.points || []) {
      ptMap.set(p.id, p);
      const px = this.sx(p.x), py = this.sy(p.y);
      if (px >= minSx && px <= maxSx && py >= minSy && py <= maxSy) {
        insideNodeIds.add(p.id);
        nodes.add(p.id);
      }
    }

    for (const m of this.truss?.members || []) {
      const a = ptMap.get(m.start_point), b = ptMap.get(m.end_point);
      if (!a || !b) continue;
      if (isWindow) {
        if (insideNodeIds.has(a.id) && insideNodeIds.has(b.id)) members.add(m.id);
      } else {
        if (segmentIntersectsRect(
          this.sx(a.x), this.sy(a.y), this.sx(b.x), this.sy(b.y),
          minSx, minSy, maxSx, maxSy
        )) {
          members.add(m.id);
        }
      }
    }

    this.setSelection(nodes, members);
  }

  scheduleDraw(main = false, overlay = false) {
    if (main) this.dirtyMain = true;
    if (overlay) this.dirtyOverlay = true;
    if (this.rafId) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      if (this.dirtyMain) {
        this.dirtyMain = false;
        this.drawMain();
      }
      if (this.dirtyOverlay) {
        this.dirtyOverlay = false;
        this.drawOverlay();
      }
    });
  }

  drawMain() {
    const svg = this.svg;
    const W = svg.clientWidth || 800;
    const H = svg.clientHeight || 500;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    this.gridLayer.replaceChildren();
    this.sceneLayer.replaceChildren();
    if (!this.scene) return;

    const overview = this.isOverview();
    if (overview) this.drawGrid(W, H);

    const frag = document.createDocumentFragment();
    for (const item of this.scene.items) {
      if (overview && (item.role === "grid" || item.role === "axis" || item.role === "tick")) continue;
      this["draw_" + item.type]?.(item, frag);
    }
    this.sceneLayer.appendChild(frag);
  }

  drawGrid(W, H) {
    const frag = document.createDocumentFragment();
    const xMin = this.wx(0), xMax = this.wx(W);
    const yMin = this.wy(H), yMax = this.wy(0);
    const snapStep = this.getSnapStep();

    let majorStep = MAJOR_STEPS[MAJOR_STEPS.length - 1];
    for (const s of MAJOR_STEPS) {
      if (s >= snapStep && s * this.scale >= 60) { majorStep = s; break; }
    }

    if (snapStep * this.scale >= 12 && snapStep < majorStep) {
      const d = [];
      const maxLines = 360;
      const sx0 = Math.floor(xMin / snapStep) * snapStep;
      const sy0 = Math.floor(yMin / snapStep) * snapStep;
      for (let x = sx0, n = 0; x <= xMax && n < maxLines; x += snapStep, n++) {
        d.push(`M${this.sx(x).toFixed(1)},0V${H}`);
      }
      for (let y = sy0, n = 0; y <= yMax && n < maxLines; y += snapStep, n++) {
        d.push(`M0,${this.sy(y).toFixed(1)}H${W}`);
      }
      if (d.length) svgEl("path", { d: d.join(""), class: "r-grid-minor", "stroke-width": 1 }, frag);
    }

    const dMajor = [];
    const mx0 = Math.floor(xMin / majorStep) * majorStep;
    const my0 = Math.floor(yMin / majorStep) * majorStep;
    const dec = stepDecimals(majorStep);
    const tickY = Math.max(16, Math.min(H - 42, this.sy(0) + 14));
    const tickX = Math.max(8, Math.min(W - 36, this.sx(0) + 6));

    for (let x = mx0, n = 0; x <= xMax && n < 200; x += majorStep, n++) {
      const val = Number(x.toFixed(dec)) || 0;
      const px = this.sx(val);
      dMajor.push(`M${px.toFixed(1)},0V${H}`);
      if (val !== 0 && px > 24 && px < W - 16) {
        const lbl = svgEl("text", { x: px, y: tickY, "text-anchor": "middle", class: "t-tick" }, frag);
        lbl.textContent = String(val);
      }
    }
    for (let y = my0, n = 0; y <= yMax && n < 200; y += majorStep, n++) {
      const val = Number(y.toFixed(dec)) || 0;
      const py = this.sy(val);
      dMajor.push(`M0,${py.toFixed(1)}H${W}`);
      if (val !== 0 && py > 14 && py < H - 46) {
        const lbl = svgEl("text", { x: tickX, y: py + 4, "text-anchor": "start", class: "t-tick" }, frag);
        lbl.textContent = String(val);
      }
    }
    if (dMajor.length) svgEl("path", { d: dMajor.join(""), class: "r-grid-major", "stroke-width": 1 }, frag);

    const ax0 = this.sx(0), ay0 = this.sy(0);
    if (ax0 >= 0 && ax0 <= W) svgEl("line", { x1: ax0, y1: 0, x2: ax0, y2: H, class: "r-axis", "stroke-width": 1.6 }, frag);
    if (ay0 >= 0 && ay0 <= H) svgEl("line", { x1: 0, y1: ay0, x2: W, y2: ay0, class: "r-axis", "stroke-width": 1.6 }, frag);
    if (ax0 > 8 && ax0 < W - 16 && ay0 > 14 && ay0 < H - 44) {
      const o = svgEl("text", { x: ax0 + 6, y: ay0 + 14, class: "t-tick" }, frag);
      o.textContent = "0";
    }

    this.gridLayer.appendChild(frag);
  }

  drawOverlay() {
    this.overlayLayer.replaceChildren();
    if (!this.isOverview()) return;

    const W = this.svg.clientWidth || 800;
    const H = this.svg.clientHeight || 500;
    const frag = document.createDocumentFragment();
    const pts = this.truss?.points || [];
    const ptMap = new Map(pts.map((p) => [p.id, p]));

    if (this.selection.members.size) {
      for (const m of this.truss?.members || []) {
        if (!this.selection.members.has(m.id)) continue;
        const a = ptMap.get(m.start_point), b = ptMap.get(m.end_point);
        if (!a || !b) continue;
        svgEl("line", {
          x1: this.sx(a.x), y1: this.sy(a.y), x2: this.sx(b.x), y2: this.sy(b.y),
          class: "r-selected-member",
        }, frag);
      }
    }
    if (this.selection.nodes.size) {
      for (const id of this.selection.nodes) {
        const p = ptMap.get(id);
        if (!p) continue;
        svgEl("circle", {
          cx: this.sx(p.x), cy: this.sy(p.y), r: 10.5, class: "r-selected-node",
        }, frag);
      }
    }

    if (this.smartGuides.length) {
      for (const g of this.smartGuides) {
        if (g.axis === "v") {
          const x = this.sx(g.val);
          svgEl("line", { x1: x, y1: 0, x2: x, y2: H, class: "r-smart-guide" }, frag);
          for (const a of g.anchors) {
            svgEl("circle", { cx: this.sx(a.x), cy: this.sy(a.y), r: 5.5, class: "r-smart-anchor" }, frag);
          }
          const ty = Math.max(24, Math.min(H - 54, this.sy(g.target.y) - 14));
          const lbl = svgEl("text", { x: x + 7, y: ty, class: "t-smart-tag" }, frag);
          lbl.textContent = `X = ${fmtNum(g.val, 3)}`;
        } else if (g.axis === "h") {
          const y = this.sy(g.val);
          svgEl("line", { x1: 0, y1: y, x2: W, y2: y, class: "r-smart-guide" }, frag);
          for (const a of g.anchors) {
            svgEl("circle", { cx: this.sx(a.x), cy: this.sy(a.y), r: 5.5, class: "r-smart-anchor" }, frag);
          }
          const tx = Math.max(14, Math.min(W - 86, this.sx(g.target.x) + 12));
          const lbl = svgEl("text", { x: tx, y: y - 7, class: "t-smart-tag" }, frag);
          lbl.textContent = `Y = ${fmtNum(g.val, 3)}`;
        } else if (g.axis === "angle") {
          const p2 = {
            x: g.origin.x + Math.cos(g.angleRad),
            y: g.origin.y + Math.sin(g.angleRad),
          };
          this.drawInfiniteLine(
            g.origin,
            p2,
            W,
            H,
            g.locked ? "r-angle-guide locked" : "r-angle-guide",
            frag
          );
          svgEl("circle", {
            cx: this.sx(g.origin.x),
            cy: this.sy(g.origin.y),
            r: 5.5,
            class: "r-smart-anchor",
          }, frag);
          if (g.snappedToIntersection) {
            svgEl("circle", {
              cx: this.sx(g.target.x),
              cy: this.sy(g.target.y),
              r: 7.5,
              class: "r-intersect-ring",
            }, frag);
          }
          const lx = Math.max(14, Math.min(W - 120, this.sx(g.target.x) + 12));
          const ly = Math.max(24, Math.min(H - 44, this.sy(g.target.y) - 14));
          const lbl = svgEl("text", { x: lx, y: ly, class: "t-angle-tag" }, frag);
          lbl.textContent = `${fmtNum(g.angleDeg, 1)}° · L=${fmtNum(g.length, 2)}`;
        }
      }
    }

    if (this.dragState?.moved) {
      const { movingIds, origins, dx, dy } = this.dragState;
      const movedPos = (id) => {
        const orig = origins.get(id);
        if (orig) return { x: orig.x + dx, y: orig.y + dy };
        const p = ptMap.get(id);
        return p ? { x: p.x, y: p.y } : null;
      };
      for (const m of this.truss?.members || []) {
        if (!movingIds.has(m.start_point) && !movingIds.has(m.end_point)) continue;
        const a = movedPos(m.start_point), b = movedPos(m.end_point);
        if (!a || !b) continue;
        svgEl("line", {
          x1: this.sx(a.x), y1: this.sy(a.y), x2: this.sx(b.x), y2: this.sy(b.y),
          class: "r-preview-line",
        }, frag);
      }
      for (const id of movingIds) {
        const pos = movedPos(id);
        if (!pos) continue;
        svgEl("circle", {
          cx: this.sx(pos.x), cy: this.sy(pos.y), r: 6.5, class: "r-ghost-node",
        }, frag);
      }
      this.overlayLayer.appendChild(frag);
      return;
    }

    if (this.boxSelect?.moved) {
      const { x1, y1, x2, y2 } = this.boxSelect;
      const isWindow = x2 >= x1;
      svgEl("rect", {
        x: Math.min(x1, x2),
        y: Math.min(y1, y2),
        width: Math.abs(x2 - x1),
        height: Math.abs(y2 - y1),
        class: isWindow ? "r-sel-window" : "r-sel-crossing",
      }, frag);
      this.overlayLayer.appendChild(frag);
      return;
    }

    if (!this.pointer) {
      this.overlayLayer.appendChild(frag);
      return;
    }

    const px = this.sx(this.pointer.wx), py = this.sy(this.pointer.wy);

    if (this.toolMode) {
      if (this.toolMode.type === "connect") {
        const startPt = ptMap.get(this.toolMode.fromId);
        if (startPt) {
          svgEl("line", {
            x1: this.sx(startPt.x), y1: this.sy(startPt.y), x2: px, y2: py,
            class: "r-preview-line",
          }, frag);
        }
      } else if (this.toolMode.type === "angle") {
        const fromPt = ptMap.get(this.toolMode.fromId);
        if (fromPt) {
          svgEl("line", {
            x1: this.sx(fromPt.x), y1: this.sy(fromPt.y), x2: px, y2: py,
            class: "r-angle-preview",
          }, frag);
          svgEl("circle", {
            cx: px, cy: py, r: 5, class: "r-smart-anchor",
          }, frag);
        }
      } else if (this.toolMode.type === "copy") {
        const dx = this.pointer.wx - this.toolMode.baseX;
        const dy = this.pointer.wy - this.toolMode.baseY;
        this.drawSubgraphGhost(
          this.toolMode.subgraph,
          (x, y) => ({ x: x + dx, y: y + dy }),
          frag
        );
      } else if (this.toolMode.type === "mirror") {
        const axis = this.getMirrorAxis(this.toolMode, this.pointer);
        if (axis) {
          this.drawInfiniteLine(axis.p1, axis.p2, W, H, "r-mirror-axis", frag);
          this.drawSubgraphGhost(
            this.toolMode.subgraph,
            (x, y) => reflectPoint(x, y, axis.p1.x, axis.p1.y, axis.p2.x, axis.p2.y),
            frag
          );
        }
      }
    }

    if (this.pointer.snapNodeId) {
      svgEl("circle", { cx: px, cy: py, r: 10, class: "r-snap-node" }, frag);
    } else {
      svgEl("line", { x1: px - 8, y1: py, x2: px + 8, y2: py, class: "r-snap-cross" }, frag);
      svgEl("line", { x1: px, y1: py - 8, x2: px, y2: py + 8, class: "r-snap-cross" }, frag);
      svgEl("circle", { cx: px, cy: py, r: 4, class: "r-snap-ring" }, frag);
    }

    this.overlayLayer.appendChild(frag);
  }

  getMirrorAxis(mode, ptr) {
    if (mode.axisMode === "vertical") {
      return { p1: { x: ptr.wx, y: 0 }, p2: { x: ptr.wx, y: 1 } };
    }
    if (mode.axisMode === "horizontal") {
      return { p1: { x: 0, y: ptr.wy }, p2: { x: 1, y: ptr.wy } };
    }
    if (mode.axisMode === "two_point" && mode.p1) {
      if (Math.hypot(ptr.wx - mode.p1.x, ptr.wy - mode.p1.y) < 1e-6) return null;
      return { p1: mode.p1, p2: { x: ptr.wx, y: ptr.wy } };
    }
    return null;
  }

  drawInfiniteLine(p1, p2, W, H, cls, parent) {
    const x1 = this.sx(p1.x), y1 = this.sy(p1.y);
    const x2 = this.sx(p2.x), y2 = this.sy(p2.y);
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) return;
    const span = Math.hypot(W, H) * 2;
    const ux = dx / len, uy = dy / len;
    svgEl("line", {
      x1: x1 - ux * span, y1: y1 - uy * span,
      x2: x1 + ux * span, y2: y1 + uy * span,
      class: cls,
    }, parent);
  }

  drawSubgraphGhost(subgraph, mapFn, parent) {
    const mapped = new Map();
    for (const p of subgraph.points) {
      mapped.set(p.id, mapFn(p.x, p.y));
    }
    for (const m of subgraph.members) {
      const a = mapped.get(m.start_point), b = mapped.get(m.end_point);
      if (!a || !b) continue;
      svgEl("line", {
        x1: this.sx(a.x), y1: this.sy(a.y), x2: this.sx(b.x), y2: this.sy(b.y),
        class: "r-ghost-member",
      }, parent);
    }
    for (const pos of mapped.values()) {
      svgEl("circle", {
        cx: this.sx(pos.x), cy: this.sy(pos.y), r: 5.5, class: "r-ghost-node",
      }, parent);
    }
  }

  mark(node, ref) {
    if (!ref) return node;
    node.dataset.kind = ref.kind;
    node.dataset.id = ref.id;
    return node;
  }

  draw_line(l, parent) {
    const attrs = {
      x1: this.sx(l.x1), y1: this.sy(l.y1), x2: this.sx(l.x2), y2: this.sy(l.y2),
      "stroke-width": l.width, "stroke-linecap": "round", class: "r-" + l.role,
    };
    if (l.dash) attrs["stroke-dasharray"] = "6 5";
    svgEl("line", attrs, parent);
    if (l.ref) {
      this.mark(svgEl("line", { ...attrs, class: "hit", "stroke-width": l.width + 14 }, parent), l.ref);
    }
  }

  draw_polygon(p, parent) {
    const points = p.points.map(([x, y]) => `${this.sx(x)},${this.sy(y)}`).join(" ");
    svgEl("polygon", {
      points, "stroke-width": p.width,
      class: "r-" + p.role + (p.fill ? " filled" : ""),
      fill: p.fill ? "" : "none", "stroke-linejoin": "round",
    }, parent);
  }

  draw_arrow(a, parent) {
    const x1 = this.sx(a.x1), y1 = this.sy(a.y1), x2 = this.sx(a.x2), y2 = this.sy(a.y2);
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    const head = Math.min(13, len * 0.5), half = head * 0.42;
    const bx = x2 - ux * head, by = y2 - uy * head;
    svgEl("line", {
      x1, y1, x2: bx, y2: by, "stroke-width": a.width,
      "stroke-linecap": "round", class: "r-" + a.role,
    }, parent);
    const role = a.role.replace("force_", "");
    svgEl("polygon", {
      points: `${x2},${y2} ${bx - uy * half},${by + ux * half} ${bx + uy * half},${by - ux * half}`,
      class: "head-" + role, stroke: "none",
    }, parent);
  }

  draw_dot(d, parent) {
    const node = svgEl("circle", {
      cx: this.sx(d.x), cy: this.sy(d.y), r: d.radius,
      class: "r-" + d.role + (d.ref ? " clickable" : ""),
    }, parent);
    this.mark(node, d.ref);
  }

  draw_label(l, parent) {
    const node = svgEl("text", {
      x: this.sx(l.x) + l.dx, y: this.sy(l.y) + l.dy,
      "text-anchor": l.anchor, "font-size": l.size,
      "font-weight": l.bold ? 700 : 400, class: "t-" + l.role,
    }, parent);
    node.textContent = l.text;
  }
}
