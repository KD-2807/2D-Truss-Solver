"use strict";

const ModelActions = {
  nextId(collection) {
    return Editing.next_id(this.truss[collection] || [], TABLES[collection].prefix);
  },

  blankRow(name) {
    const id = this.nextId(name);
    const points = this.truss.points || [];
    const first = points.length ? points[0].id : "";
    const mats = this.truss.materials || [];
    switch (name) {
      case "points": return { id, name: id, x: 0, y: 0 };
      case "members": return { id, name: id, start_point: first, end_point: first, material: mats.length ? mats[0].id : "" };
      case "materials": return { ...this.material, id, name: id };
      case "loads": return { id, name: id, point: first, Fx: 0, Fy: 0 };
      default: return { id, name: id, point: first, type: "pin" };
    }
  },

  hasSelection() {
    return (this.renderer.selection.nodes.size + this.renderer.selection.members.size) > 0;
  },

  selectAll() {
    this.renderer.setSelection(
      (this.truss.points || []).map((p) => p.id),
      (this.truss.members || []).map((m) => m.id)
    );
  },

  updateSelectionBar(sel) {
    const bar = this.$("selection-bar");
    if (!bar) return;
    const n = sel?.nodes?.size || 0;
    const m = sel?.members?.size || 0;
    if ((n === 0 && m === 0) || this.renderer?.toolMode) {
      bar.hidden = true;
      return;
    }
    this.$("sel-summary").textContent = this.t("cad.sel_summary", { n, m });
    bar.hidden = false;
  },

  extractSubgraph(nodes, members) {
    const selection = this.renderer.selection;
    return Editing.extract_subgraph(this.truss,
      Array.from(nodes ?? selection.nodes), Array.from(members ?? selection.members));
  },

  deleteSelection() {
    if (!this.hasSelection()) return;
    const { nodes, members } = this.renderer.selection;
    Object.assign(this.truss, Editing.delete_entities(this.truss, Array.from(nodes), Array.from(members)));
    this.renderer.clearSelection();
    this.commitEdit();
  },

  transformSelection(group, offset, axis) {
    if (!group.points.length) return;
    const selected = Editing.transform_geometry(this.truss, group, offset, axis, this.material);
    this.renderer.setSelection(selected.nodes, selected.members);
    this.commitEdit();
  },

  applyCopy(group, dx, dy) {
    this.transformSelection(group, [dx, dy], null);
  },

  applyMirror(group, p1, p2) {
    this.transformSelection(group, null, [p1.x, p1.y, p2.x, p2.y]);
  },

  commitEdit() {
    this.renderer.setTruss(this.truss);
    this.editor.render();
    this.modelChanged();
  },

  addPoint(x, y) {
    const pt = Editing.add_point(this.truss, x, y);
    this.commitEdit();
    return pt;
  },

  updatePoint(id, patch) {
    const pt = (this.truss.points || []).find((p) => p.id === id);
    if (!pt) return;
    Object.assign(pt, patch);
    this.commitEdit();
  },

  updateMultiplePoints(updates) {
    Editing.move_points(this.truss, updates);
    this.commitEdit();
  },

  deletePoint(id) {
    Object.assign(this.truss, Editing.delete_entities(this.truss, [id], []));
    this.commitEdit();
  },

  setMemberMaterial(memberId, matId) {
    const m = (this.truss.members || []).find((x) => x.id === memberId);
    if (!m) return;
    m.material = matId;
    this.commitEdit();
  },

  deleteMember(id) {
    Object.assign(this.truss, Editing.delete_entities(this.truss, [], [id]));
    this.commitEdit();
  },

  addLoad(pointId, Fx, Fy) {
    const id = this.nextId("loads");
    (this.truss.loads ||= []).push({ id, name: id, point: pointId, Fx, Fy });
    this.commitEdit();
  },

  updateLoad(loadId, patch) {
    const l = (this.truss.loads || []).find((x) => x.id === loadId);
    if (!l) return;
    Object.assign(l, patch);
    this.commitEdit();
  },

  deleteLoad(loadId) {
    this.truss.loads = (this.truss.loads || []).filter((l) => l.id !== loadId);
    this.commitEdit();
  },

  setSupport(pointId, type) {
    Editing.set_support(this.truss, pointId, type);
    this.commitEdit();
  },

  deleteSupportByPoint(pointId) {
    this.truss.supports = (this.truss.supports || []).filter((s) => s.point !== pointId);
    this.commitEdit();
  },

};
