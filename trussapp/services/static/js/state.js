"use strict";

const App = {
  ...CadTools, ...ModelActions, ...MenuActions, ...DialogActions, ...FileActions, ...ViewActions,
  id: null,
  truss: {},
  lang: localStorage.getItem("lang") || "en",
  i18n: {},
  mode: "overview",
  target: null,
  view: null,
  timer: null,
  seq: 0,
  dom: {},

  $(id) { return this.dom[id] || (this.dom[id] = document.getElementById(id)); },

  t(key, params = {}) {
    const fallback = LOCAL_I18N[this.lang.startsWith("vi") ? "vi" : "en"] || LOCAL_I18N.en;
    let text = this.i18n[key] ?? fallback[key] ?? key;
    for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, v);
    return text;
  },

  async init() {
    try {
      this.material = (await Api.get("/api/defaults")).material;
    } catch (error) {
      console.warn("Loading bundled model defaults", error);
      this.material = (await Api.get("/static/defaults.json")).material;
    }
    ContextMenu.init(this.$("ctx-menu"));
    this.renderer = new Renderer(this.$("canvas"), {
      onSelect: (kind, id) => this.select(kind, id),
      onContextMenu: (hit, cx, cy) => this.openContextMenu(hit, cx, cy),
      onInteractStart: () => ContextMenu.hide(),
      onZoomChange: (pct) => { this.$("hud-zoom").textContent = `${pct}%`; },
      onPointerMove: (wx, wy, step) => {
        const d = Math.max(2, stepDecimals(step));
        this.$("hud-coords").textContent = `X: ${wx.toFixed(d)}  Y: ${wy.toFixed(d)}`;
      },
      onNodesMoved: (updates) => this.updateMultiplePoints(updates),
      onSelectionChange: (sel) => this.updateSelectionBar(sel),
      onToolPick: (tool, ptr) => this.handleToolPick(tool, ptr),
      onCancelTool: () => this.cancelTool(),
    });
    this.editor = new Editor(this.$("editor-body"), this.$("tabs"), this);

    const languages = await Api.get("/api/languages");
    const select = this.$("language");
    for (const [code, name] of Object.entries(languages)) {
      select.add(new Option(name, code, false, code === this.lang));
    }
    select.onchange = async () => {
      this.lang = select.value;
      localStorage.setItem("lang", this.lang);
      await this.loadI18n();
      this.refreshAll();
      this.notifyTools("truss-language");   // <-- thêm
    };

    this.$("btn-back").onclick = () => this.back();
    this.$("btn-load-template").onclick = () => this.loadTemplate(this.$("template").value);
    this.$("template").onchange = (e) => this.loadTemplate(e.target.value);
    this.$("btn-save").onclick = () => this.saveFile();
    this.$("btn-open").onclick = () => this.$("file-input").click();
    this.$("file-input").onchange = (e) => this.openFile(e.target.files[0]);

    this.$("btn-zoom-in").onclick = () => this.renderer.zoomBy(1.25);
    this.$("btn-zoom-out").onclick = () => this.renderer.zoomBy(0.8);
    this.$("btn-zoom-fit").onclick = () => this.renderer.fitBounds();
    this.$("snap-step").onchange = (e) => this.renderer.setSnapStep(e.target.value);

    const polarSel = this.$("polar-step");
    if (polarSel) {
      polarSel.onchange = (e) => this.renderer.setPolarStep(e.target.value);
    }

    const btnGuides = this.$("btn-guides");
    btnGuides.onclick = () => {
      const next = !this.renderer.guidesEnabled;
      this.renderer.setGuidesEnabled(next);
      btnGuides.classList.toggle("active", next);
    };

    this.$("btn-sel-copy").onclick = () => this.startCopyInteractive();
    this.$("btn-sel-mirror-v").onclick = () => this.startMirror("vertical");
    this.$("btn-sel-mirror-h").onclick = () => this.startMirror("horizontal");
    this.$("btn-sel-delete").onclick = () => this.deleteSelection();
    this.$("btn-sel-clear").onclick = () => this.renderer.clearSelection();

    this.$("tb-import").onclick = () => this.$("excel-input").click();
    this.$("excel-input").onchange = (e) => this.importExcel(e.target.files[0]);
    this.$("tb-export").onclick = () => this.exportExcel("results");
    this.$("tb-template").onclick = () => this.exportExcel("input");
    this.$("tb-validate").onclick = () => this.validate();
    this.$("tb-results").onclick = () => this.toggleResults();
    for (const button of document.querySelectorAll("#toolsbar [data-tool]")) {
      button.onclick = () => this.openTool(button.dataset.tool);
    }
    let showResults = true;
    try { showResults = localStorage.getItem("results_visible") !== "0"; } catch { /* default */ }
    this.setResultsVisible(showResults, false);

    document.addEventListener("keydown", (e) => {
      const inInput = ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName);
      if (e.key === "Escape") {
        if (!this.$("modal-backdrop").hidden) { this.$("modal-backdrop").hidden = true; return; }
        if (!this.$("ctx-menu").hidden) { ContextMenu.hide(); return; }
        if (this.renderer.toolMode) { this.cancelTool(); return; }
        if (this.renderer.selection.nodes.size || this.renderer.selection.members.size) {
          this.renderer.clearSelection();
          return;
        }
        if (this.mode !== "overview") this.back();
        return;
      }

      if (inInput) return;
      if (e.key.toLowerCase() === "r" && !e.ctrlKey && !e.metaKey && !e.altKey &&
          this.$("modal-backdrop").hidden) {
        this.toggleResults();
        return;
      }
      if (this.mode !== "overview") return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        this.selectAll();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        if (this.hasSelection()) {
          e.preventDefault();
          this.startCopyInteractive();
        }
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (this.hasSelection()) {
          e.preventDefault();
          this.deleteSelection();
        }
      }
    });

    await this.loadI18n();
    this.templates = await Api.get("/api/templates");
    this.fillTemplates();
    await this.loadTemplate(this.templates[0].key);
  },

  async loadI18n() {
    this.i18n = await Api.get(`/api/i18n/${this.lang}`);
    document.documentElement.lang = this.lang;
    this.fillStaticTexts();
  },

  fillStaticTexts() {
    const set = (id, key) => { const el = this.$(id); if (el) el.textContent = this.t(key); };
    set("app-title", "app.title");
    set("app-caption", "app.caption");
    set("lbl-language", "ui.language");
    set("lbl-template", "ui.template");
    set("btn-load-template", "ui.load_template");
    set("btn-open", "ui.open");
    set("btn-save", "ui.save");
    set("btn-back", "ui.back");
    set("lbl-snap", "cad.snap");
    set("lbl-polar", "cad.polar");
    set("btn-guides", "cad.guides");
    set("btn-zoom-fit", "cad.fit");
    set("btn-sel-copy", "cad.copy_interactive");
    set("btn-sel-mirror-v", "cad.mirror_v");
    set("btn-sel-mirror-h", "cad.mirror_h");
    set("btn-sel-delete", "cad.del_selected");
    for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = this.t(el.dataset.i18n);
    this.$("tb-results").title = this.t("tb.results_tip");
    this.$("snap-step").options[0].textContent = this.t("cad.auto");
    const polarSel = this.$("polar-step");
    if (polarSel && polarSel.options.length >= 4) {
      polarSel.options[3].textContent = this.t("cad.off");
    }
    document.title = this.t("app.title");

    if (this.templates) {
      const keep = this.$("template").value;
      this.fillTemplates();
      this.$("template").value = keep;
    }
    this.$("legend").innerHTML = ["tension", "compression", "zero"]
      .map((s) => `<li><i style="background:var(--${s})"></i>${this.t("ui.legend_" + s)}</li>`)
      .join("");
    this.updateSelectionBar(this.renderer?.selection);
  },

  fillTemplates() {
    const select = this.$("template");
    select.replaceChildren();
    for (const tpl of this.templates) {
      const label = this.i18n["template." + tpl.key] || tpl.name;
      select.add(new Option(label, tpl.key));
    }
    select.add(new Option(this.t("cad.blank_space"), BLANK_TEMPLATE_KEY));
  },

  createBlankTruss() {
    return {
      points: [],
      members: [],
      materials: [{ ...this.material }],
      loads: [],
      supports: [],
    };
  },

  async loadTemplate(key) {
    await this.loadTemplateModel(key);
    this.notifyTools("truss-replaced");
  },

  async loadTemplateModel(key) {
    if (this.timer) await this.persist();
    else await this.saving;
    this.cancelTool();
    this.renderer.clearSelection();
    this.mode = "overview";
    this.target = null;

    if (key === BLANK_TEMPLATE_KEY) {
      const blank = this.createBlankTruss();
      try {
        const created = await Api.post("/api/trusses", { truss: blank });
        this.id = created.id;
        this.truss = created.truss;
        this.renderer.setTruss(this.truss);
        this.editor.render();
        await this.fetchView({ fit: true });
      } catch (error) {
        this.id = null;
        this.truss = blank;
        this.renderer.setTruss(this.truss);
        this.editor.render();
        this.renderLocalFallback({ fit: true });
        this.showError(new Error(`Server unavailable; using local mode. ${error.message}`));
      }
      return;
    }

    try {
      const created = await Api.post("/api/trusses", { template: key });
      this.id = created.id;
      this.truss = created.truss;
      this.renderer.setTruss(this.truss);
      this.editor.render();
      await this.fetchView({ fit: true });
    } catch (error) {
      this.showError(error);
    }
  },

  async select(kind, id) {
    if (this.timer) await this.persist();
    else await this.saving;
    if (this.mode !== "overview") return;
    if (!this.resultsOn) this.setResultsVisible(true);
    this.cancelTool();
    this.mode = kind;
    this.target = id;
    this.fetchView({ fit: true });
  },

  back() {
    this.mode = "overview";
    this.target = null;
    this.fetchView({ fit: true });
  },

  modelChanged() {
    ++this.seq;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.persist(), 350);
  },

  persist(notify = true) {
    clearTimeout(this.timer);
    this.timer = null;
    const document = this.truss;
    const save = () => document === this.truss ? this.saveCurrent(notify) : undefined;
    this.saving = (this.saving || Promise.resolve()).then(save, save);
    return this.saving;
  },

  async saveCurrent(notify) {
    const document = this.truss;
    try {
      if (!this.id) {
        const created = await Api.post("/api/trusses", { truss: this.truss });
        if (this.truss !== document) return;
        this.id = created.id;
      } else {
        await Api.put(`/api/trusses/${this.id}`, this.truss);
      }
    } catch (e) {
      if (!this.id) {
        this.renderLocalFallback({ fit: false });
        this.showError(e);
        return;
      }
      this.showError(e);
      return;
    }
    if (this.truss !== document || this.timer) return;
    const wasSubView = this.mode !== "overview";
    this.mode = "overview";
    this.target = null;
    await this.fetchView({ fit: wasSubView });
    if (notify) this.notifyTools("truss-changed");
  },

  openTool(key) {
    this.toolWindows ||= {};
    const existing = this.toolWindows[key];
    if (existing && !existing.closed) {
      existing.focus();
      return;
    }
    const win = window.open(`/static/tools.html#${key}`, `truss-tool-${key}`, "width=960,height=640");
    if (!win) {
      this.showError(new Error("The browser blocked the tool window. Allow pop-ups for this page."));
      return;
    }
    this.toolWindows[key] = win;
  },

  notifyTools(message) {
    for (const [key, win] of Object.entries(this.toolWindows || {})) {
      if (!win || win.closed) delete this.toolWindows[key];
      else win.postMessage(message, location.origin);
    }
  },

  /* Called by tool windows (tools.js): adopt the model they edited, save it, redraw. */
  async replaceFromTools(data, apply = true, notify = true) {
    if (!apply) return;
    clearTimeout(this.timer);
    this.truss = structuredClone(data);
    this.renderer.setTruss(this.truss);
    this.editor.render();
    await this.persist(notify);
  },

};
