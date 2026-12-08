"use strict";

const CadTools = {
  setTool(mode, hint, params = {}) {
    this.renderer.setToolMode(mode);
    const banner = this.$("connect-banner");
    banner.hidden = !hint;
    banner.textContent = hint ? this.t(hint, params) : "";
    this.updateSelectionBar(this.renderer.selection);
  },

  cancelTool() {
    this.setTool(null, null);
  },

  startConnect(id) {
    this.setTool({ type: "connect", fromId: id }, "cad.connect_hint", { id });
  },

  startAngleTool(id, angleDeg) {
    this.setTool({ type: "angle", fromId: id, angleDeg }, "cad.angle_hint", { id, deg: angleDeg });
  },

  createMemberByAngle(id, angle, length) {
    const origin = this.truss.points.find(point => point.id === id);
    if (!origin) return;
    const { x, y } = createPointByAngle(origin, angle, length);
    Editing.connect_point(this.truss, id, x, y, null, this.material);
    this.commitEdit();
  },

  startCopyInteractive(nodes, members) {
    const subgraph = this.extractSubgraph(nodes, members);
    if (!subgraph.points.length) return;
    const base = subgraph.points.reduce((a, b) =>
      a.x < b.x || (a.x === b.x && a.y < b.y) ? a : b);
    this.setTool({ type: "copy", baseX: base.x, baseY: base.y, subgraph }, "cad.copy_hint");
  },

  promptCopyOffset(nodes, members) {
    const group = this.extractSubgraph(nodes, members);
    if (!group.points.length) return;
    MiniModal.open({
      title: this.t("cad.modal_copy_offset"),
      fields: [
        { name: "dx", label: "Δx", type: "number", value: 4 },
        { name: "dy", label: "Δy", type: "number", value: 0 },
      ],
      okLabel: this.t("cad.save"), cancelLabel: this.t("cad.cancel"),
      onSubmit: ({ dx, dy }) => this.applyCopy(group, dx, dy),
    });
  },

  startMirror(axisMode, nodes, members) {
    const subgraph = this.extractSubgraph(nodes, members);
    if (!subgraph.points.length) return;
    const hints = { vertical: "cad.mirror_v_hint", horizontal: "cad.mirror_h_hint", two_point: "cad.mirror_2pt_1" };
    this.setTool({ type: "mirror", axisMode, subgraph }, hints[axisMode]);
  },

  handleToolPick(tool, ptr) {
    if (tool.type === "copy") {
      const dx = roundCoord(ptr.wx - tool.baseX), dy = roundCoord(ptr.wy - tool.baseY);
      if (dx || dy) this.applyCopy(tool.subgraph, dx, dy);
    } else if (tool.type === "mirror") {
      if (tool.axisMode === "two_point" && !tool.p1) {
        this.setTool({ ...tool, p1: { x: ptr.wx, y: ptr.wy } }, "cad.mirror_2pt_2");
        return;
      }
      const axis = this.renderer.getMirrorAxis(tool, ptr);
      if (!axis) return;
      this.cancelTool();
      this.applyMirror(tool.subgraph, axis.p1, axis.p2);
    } else if (tool.type === "connect" || tool.type === "angle") {
      this.cancelTool();
      Editing.connect_point(this.truss, tool.fromId, ptr.wx, ptr.wy, ptr.snapNodeId, this.material);
      this.commitEdit();
    }
  },
};
