"use strict";

const ContextMenu = {
  el: null,
  init(el) {
    this.el = el;
    document.addEventListener("mousedown", (e) => {
      if (!el.hidden && !el.contains(e.target)) this.hide();
    });
    window.addEventListener("resize", () => this.hide());
  },

  hide() { if (this.el) this.el.hidden = true; },

  show(x, y, entries) {
    const frag = document.createDocumentFragment();
    for (const item of entries) {
      if (item.sep) {
        const d = document.createElement("div");
        d.className = "ctx-sep";
        frag.appendChild(d);
      } else if (item.title) {
        const d = document.createElement("div");
        d.className = "ctx-title";
        d.textContent = item.title;
        frag.appendChild(d);
      } else if (item.pills) {
        const row = document.createElement("div");
        row.className = "ctx-row";
        for (const p of item.pills) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ctx-pill" + (p.active ? " active" : "");
          btn.textContent = p.label;
          btn.onclick = () => { this.hide(); p.action(); };
          row.appendChild(btn);
        }
        frag.appendChild(row);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ctx-item" + (item.danger ? " danger" : "");
        const span = document.createElement("span");
        span.textContent = item.label;
        btn.appendChild(span);
        if (item.meta) {
          const meta = document.createElement("span");
          meta.className = "ctx-meta";
          meta.textContent = item.meta;
          btn.appendChild(meta);
        }
        btn.onclick = () => { this.hide(); item.action(); };
        frag.appendChild(btn);
      }
    }

    this.el.replaceChildren(frag);
    this.el.hidden = false;

    const pad = 8;
    const w = this.el.offsetWidth;
    const h = this.el.offsetHeight;
    this.el.style.left = `${Math.max(pad, Math.min(x, window.innerWidth - w - pad))}px`;
    this.el.style.top = `${Math.max(pad, Math.min(y, window.innerHeight - h - pad))}px`;
  },
};



const MenuActions = {
  appendSelectionMenuEntries(items, seedNodes = null, seedMembers = null) {
    const sub = seedNodes || seedMembers
      ? this.extractSubgraph(seedNodes, seedMembers)
      : this.extractSubgraph();
    if (!sub.points.length) return;
    items.push(
      { sep: true },
      { title: this.t("cad.sel_title", { n: sub.points.length, m: sub.members.length }) },
      { label: this.t("cad.copy_interactive"), action: () => this.startCopyInteractive(seedNodes, seedMembers) },
      { label: this.t("cad.copy_offset"), action: () => this.promptCopyOffset(seedNodes, seedMembers) },
      { label: this.t("cad.mirror_v"), action: () => this.startMirror("vertical", seedNodes, seedMembers) },
      { label: this.t("cad.mirror_h"), action: () => this.startMirror("horizontal", seedNodes, seedMembers) },
      { label: this.t("cad.mirror_2pt"), action: () => this.startMirror("two_point", seedNodes, seedMembers) }
    );
  },

  openContextMenu(hit, cx, cy) {
    if (hit.kind === "non_overview") {
      ContextMenu.show(cx, cy, [
        { label: this.t("cad.back_overview"), action: () => this.back() },
        { label: this.t("cad.reset_view"), action: () => this.renderer.fitBounds() },
      ]);
      return;
    }

    if (hit.kind === "empty") {
      const sx = fmtNum(hit.x, 3), sy = fmtNum(hit.y, 3);
      const items = [
        { title: this.t("cad.empty_title", { x: sx, y: sy }) },
        { label: this.t("cad.add_point", { x: sx, y: sy }), action: () => this.addPoint(hit.x, hit.y) },
      ];
      if ((this.truss.points || []).length) {
        items.push({ label: this.t("cad.select_all"), action: () => this.selectAll() });
      }
      if (this.hasSelection()) {
        this.appendSelectionMenuEntries(items);
        items.push(
          { label: this.t("cad.del_selected"), danger: true, action: () => this.deleteSelection() },
          { label: this.t("cad.clear_sel"), action: () => this.renderer.clearSelection() }
        );
      }
      items.push(
        { sep: true },
        { label: this.t("cad.reset_view"), action: () => this.renderer.fitBounds() }
      );
      ContextMenu.show(cx, cy, items);
      return;
    }

    if (hit.kind === "joint") {
      const p = hit.point;
      const inMultiSel = this.renderer.selection.nodes.has(p.id) &&
        (this.renderer.selection.nodes.size + this.renderer.selection.members.size) > 1;
      const loads = (this.truss.loads || []).filter((l) => l.point === p.id);
      const support = (this.truss.supports || []).find((s) => s.point === p.id);

      const items = [
        { title: this.t("cad.node_title", { id: p.id, x: fmtNum(p.x, 3), y: fmtNum(p.y, 3) }) },
        { label: this.t("cad.connect_member"), action: () => this.startConnect(p.id) },
        { label: this.t("cad.create_angle"), action: () => this.promptCreateAngle(p.id) },
        { label: this.t("cad.add_load"), action: () => this.promptLoad(p.id) },
      ];

      if (loads.length) {
        items.push({ sep: true });
        for (const l of loads) {
          const vec = `(${fmtNum(l.Fx, 2)}, ${fmtNum(l.Fy, 2)})`;
          items.push({ label: this.t("cad.edit_load", { id: l.id }), meta: vec, action: () => this.promptLoad(p.id, l) });
          items.push({ label: this.t("cad.del_load", { id: l.id }), danger: true, action: () => this.deleteLoad(l.id) });
        }
      }

      items.push(
        { sep: true },
        { title: this.t("cad.support_label") },
        {
          pills: SUPPORT_KINDS.map((k) => ({
            label: this.t("support." + k),
            active: support?.type === k,
            action: () => this.setSupport(p.id, k),
          })),
        }
      );
      if (support) {
        items.push({ label: this.t("cad.del_support", { id: support.id }), danger: true, action: () => this.deleteSupportByPoint(p.id) });
      }

      if (inMultiSel) {
        this.appendSelectionMenuEntries(items);
      } else {
        this.appendSelectionMenuEntries(items, new Set([p.id]), new Set());
      }

      items.push(
        { sep: true },
        { label: this.t("cad.edit_point"), action: () => this.promptPoint(p) },
        { label: this.t("cad.inspect_node"), action: () => this.select("joint", p.id) },
        {
          label: inMultiSel ? this.t("cad.del_selected") : this.t("cad.del_node", { id: p.id }),
          danger: true,
          action: () => (inMultiSel ? this.deleteSelection() : this.deletePoint(p.id)),
        }
      );

      ContextMenu.show(cx, cy, items);
      return;
    }

    if (hit.kind === "member") {
      const m = hit.member;
      const inMultiSel = this.renderer.selection.members.has(m.id) &&
        (this.renderer.selection.nodes.size + this.renderer.selection.members.size) > 1;
      const mats = this.truss.materials || [];
      const items = [
        { title: this.t("cad.member_title", { id: m.id, a: m.start_point, b: m.end_point }) },
        { label: this.t("cad.inspect_member"), action: () => this.select("member", m.id) },
      ];
      if (mats.length > 1) {
        items.push(
          { sep: true },
          { title: this.t("cad.material_label") },
          {
            pills: mats.map((mat) => ({
              label: mat.id,
              active: m.material === mat.id,
              action: () => this.setMemberMaterial(m.id, mat.id),
            })),
          }
        );
      }
      if (inMultiSel) {
        this.appendSelectionMenuEntries(items);
      } else {
        this.appendSelectionMenuEntries(items, new Set(), new Set([m.id]));
      }
      items.push(
        { sep: true },
        {
          label: inMultiSel ? this.t("cad.del_selected") : this.t("cad.del_member", { id: m.id }),
          danger: true,
          action: () => (inMultiSel ? this.deleteSelection() : this.deleteMember(m.id)),
        }
      );
      ContextMenu.show(cx, cy, items);
    }
  },

};
