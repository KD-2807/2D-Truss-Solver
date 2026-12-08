"use strict";

const ViewActions = {
  async fetchView({ fit = false } = {}) {
    const ticket = ++this.seq;
    const qs = new URLSearchParams({ mode: this.mode, lang: this.lang });
    if (this.target) qs.set("target", this.target);
    try {
      const view = await Api.get(`/api/trusses/${this.id}/view?${qs}`);
      if (ticket !== this.seq) return;
      this.view = view;
      this.renderView({ fit });
    } catch (e) {
      if (ticket !== this.seq) return;
      if (this.mode !== "overview" && (e.status === 409 || e.status === 404)) {
        this.mode = "overview";
        this.target = null;
        return this.fetchView({ fit: true });
      }
      this.showError(e);
    }
  },

  renderView({ fit = false } = {}) {
    const v = this.view;
    this.renderer.setTruss(this.truss);
    this.renderer.show(v.scene, { fit });

    this.$("stage-title").textContent = v.scene.title;
    const name = v.scene.title.replace(/^[^ ]+ /, "");
    this.$("stage-hint").textContent = v.mode === "overview"
      ? this.t("ui.hint_overview")
      : this.t(v.mode === "joint" ? "ui.hint_joint" : "ui.hint_member", { name });

    this.$("btn-back").hidden = v.mode === "overview";
    this.$("legend").hidden = v.status !== "solved";

    const status = this.$("status");
    status.className = "status " + v.status;
    status.textContent = v.status_text;
    const stage = this.$("stage-status");
    stage.className = "stage-status " + v.status;
    stage.textContent = v.status_text;
    stage.title = v.issues.join("\n");
    this.$("tb-export").disabled = v.status !== "solved";

    const issuesFrag = document.createDocumentFragment();
    for (const text of v.issues) {
      const li = document.createElement("li");
      li.textContent = text;
      issuesFrag.appendChild(li);
    }
    this.$("issues").replaceChildren(issuesFrag);

    this.renderTables(v.panels);
  },

  renderLocalFallback({ fit = false } = {}) {
    const pts = this.truss.points || [];
    const ptMap = new Map(pts.map((p) => [p.id, p]));
    const items = [];
    for (const m of this.truss.members || []) {
      const a = ptMap.get(m.start_point), b = ptMap.get(m.end_point);
      if (!a || !b) continue;
      items.push({
        type: "line", x1: a.x, y1: a.y, x2: b.x, y2: b.y,
        width: 3, role: "member", ref: { kind: "member", id: m.id },
      });
    }
    for (const p of pts) {
      items.push({
        type: "dot", x: p.x, y: p.y, radius: 6,
        role: "node", ref: { kind: "joint", id: p.id },
      });
      items.push({
        type: "label", x: p.x, y: p.y, dx: 8, dy: -8, anchor: "start",
        size: 12, bold: true, role: "label_node", text: p.name || p.id,
      });
    }
    this.renderer.show(
      { mode: "overview", title: this.t("cad.blank_space"), bounds: [-1, -1, 10, 6], items },
      { fit }
    );
    this.$("stage-title").textContent = this.t("cad.blank_space");
    this.$("stage-hint").textContent = this.t("cad.blank_hint");
    this.$("btn-back").hidden = true;
    this.$("legend").hidden = true;
    const status = this.$("status");
    status.className = "status";
    status.textContent = this.t("cad.blank_hint");
    const stage = this.$("stage-status");
    stage.className = "stage-status";
    stage.textContent = this.t("cad.blank_hint");
    stage.title = "";
    this.$("tb-export").disabled = true;
    this.$("issues").replaceChildren();
    this.$("tables").replaceChildren();
  },

  renderTables(panels) {
    const frag = document.createDocumentFragment();
    for (const p of panels) {
      const h = document.createElement("h3");
      h.textContent = p.title;
      const table = document.createElement("table");

      if (p.columns.some((c) => c !== "")) {
        const tr = table.createTHead().insertRow();
        for (const c of p.columns) {
          const th = document.createElement("th");
          th.textContent = c;
          tr.appendChild(th);
        }
      }
      const body = table.createTBody();
      for (const row of p.rows) {
        const tr = body.insertRow();
        for (const cell of row) tr.insertCell().textContent = cell;
      }
      frag.append(h, table);

      if (p.note) {
        const note = document.createElement("div");
        note.className = "note " + (p.note_ok ? "ok" : "bad");
        note.textContent = p.note;
        frag.appendChild(note);
      }
    }
    this.$("tables").replaceChildren(frag);
  },

  showError(e) {
    const status = this.$("status");
    status.className = "status invalid_input";
    status.textContent = `${this.t("ui.error")}: ${e.message}`;
    const stage = this.$("stage-status");
    stage.className = "stage-status invalid_input";
    stage.textContent = status.textContent;
  },

  refreshAll() {
    this.editor.render();
    this.fetchView({ fit: false });
  },

  // ---- tools bar ---------------------------------------------------------------

  setResultsVisible(show, save = true) {
    this.resultsOn = show;
    document.querySelector(".layout").classList.toggle("results-hidden", !show);
    this.$("tb-results").setAttribute("aria-pressed", String(show));
    this.$("stage-status").hidden = show;
    if (save) {
      try { localStorage.setItem("results_visible", show ? "1" : "0"); } catch { /* storage unavailable */ }
    }
  },

  toggleResults() {
    this.setResultsVisible(!this.resultsOn);
  },

};
