"use strict";

const FileActions = {
  async adoptTruss(truss) {
    if (this.timer) await this.persist();
    else await this.saving;
    this.cancelTool();
    this.renderer.clearSelection();
    const created = await Api.post("/api/trusses", { truss });
    this.id = created.id;
    this.truss = created.truss;
    this.renderer.setTruss(this.truss);
    this.mode = "overview";
    this.target = null;
    this.editor.render();
    await this.fetchView({ fit: true });
    this.notifyTools("truss-replaced");
  },

  async importExcel(file) {
    if (!file) return;
    try {
      const { truss } = await Api.upload("/api/tools/import", file);
      await this.adoptTruss(truss);
    } catch (e) {
      this.showError(e);
    }
    this.$("excel-input").value = "";
  },

  async exportExcel(kind) {
    try {
      const blob = await Api.download(`/api/tools/export?kind=${kind}`, this.truss);
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement("a"), { href: url, download: `truss_${kind}.xlsx` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      this.showError(e);
    }
  },

  async validate() {
    try {
      const report = await Api.post(`/api/tools/analyze?lang=${encodeURIComponent(this.lang)}`, this.truss);
      MiniModal.open({
        title: this.t("val.title"),
        message: report.valid ? this.t("val.pass") : report.issues.join("\n"),
        okLabel: this.t("ui.ok"),
        showCancel: false,
      });
    } catch (e) {
      this.showError(e);
    }
  },

  saveFile() {
    const blob = new Blob([JSON.stringify(this.truss, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement("a"), { href: url, download: "truss.json" });
    link.click();
    URL.revokeObjectURL(url);
  },

  async openFile(file) {
    if (!file) return;
    try {
      await this.adoptTruss(JSON.parse(await file.text()));
    } catch (e) {
      this.showError(e);
    }
    this.$("file-input").value = "";
  },
};
