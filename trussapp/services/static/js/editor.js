"use strict";

const TABLES = {
  points: { prefix: "P", cols: [["id", "text"], ["name", "text"], ["x", "number"], ["y", "number"]] },
  members: { prefix: "T", cols: [["id", "text"], ["name", "text"], ["start_point", "points"], ["end_point", "points"], ["material", "materials"]] },
  materials: { prefix: "M", cols: [["id", "text"], ["name", "text"], ["A", "number"], ["E", "number"], ["density", "number"]] },
  loads: { prefix: "L", cols: [["id", "text"], ["name", "text"], ["point", "points"], ["Fx", "number"], ["Fy", "number"]] },
  supports: { prefix: "S", cols: [["id", "text"], ["name", "text"], ["point", "points"], ["type", "kinds"]] },
};

class Editor {
  constructor(root, tabs, app) {
    this.root = root;
    this.tabs = tabs;
    this.app = app;
    this.active = "points";
  }

  render() {
    const { app } = this;
    const t = (key, params) => app.t(key, params);

    const tabFrag = document.createDocumentFragment();
    for (const name of Object.keys(TABLES)) {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(name === this.active));
      b.textContent = t("tab." + name);
      b.onclick = () => { this.active = name; this.render(); };
      tabFrag.appendChild(b);
    }
    this.tabs.replaceChildren(tabFrag);

    const spec = TABLES[this.active];
    const rows = app.truss[this.active] || (app.truss[this.active] = []);
    const table = document.createElement("table");

    const headRow = table.createTHead().insertRow();
    for (const [key] of spec.cols) {
      const th = document.createElement("th");
      th.textContent = t("col." + key);
      headRow.appendChild(th);
    }
    headRow.appendChild(document.createElement("th"));

    const body = table.createTBody();
    const rowFrag = document.createDocumentFragment();
    rows.forEach((row, index) => {
      const tr = document.createElement("tr");
      for (const [key, type] of spec.cols) {
        const td = document.createElement("td");
        td.appendChild(this.input(row, key, type, index));
        tr.appendChild(td);
      }
      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "✕";
      del.title = t("ui.delete");
      del.onclick = () => {
        if (this.active === "points") app.deletePoint(row.id);
        else { rows.splice(index, 1); this.render(); app.modelChanged(); }
      };
      const tdDel = document.createElement("td");
      tdDel.appendChild(del);
      tr.appendChild(tdDel);
      rowFrag.appendChild(tr);
    });
    body.appendChild(rowFrag);

    const add = document.createElement("button");
    add.type = "button";
    add.className = "add";
    add.textContent = t("ui.add_row");
    add.onclick = () => {
      rows.push(app.blankRow(this.active));
      this.render();
      app.modelChanged();
    };
    this.root.replaceChildren(table, add);
  }

  options(type) {
    const truss = this.app.truss;
    if (type === "points") return (truss.points || []).map((p) => [p.id, p.id]);
    if (type === "materials") return (truss.materials || []).map((m) => [m.id, m.id]);
    return SUPPORT_KINDS.map((k) => [k, this.app.t("support." + k)]);
  }

  input(row, key, type, index) {
    let node;
    if (type === "text" || type === "number") {
      node = document.createElement("input");
      node.type = type === "number" ? "number" : "text";
      if (type === "number") node.step = "any";
      node.value = row[key] ?? "";
    } else {
      node = document.createElement("select");
      const opts = this.options(type);
      if (!opts.some(([v]) => v === row[key])) opts.unshift([row[key] ?? "", row[key] || "—"]);
      for (const [value, label] of opts) node.add(new Option(label, value, false, value === row[key]));
    }
    node.setAttribute("aria-label", key + " " + (index + 1));
    node.onchange = () => {
      const previous = row[key];
      if (key === "id") {
        node.value = node.value.trim();
        if (!Editing.valid_row_id(this.app.truss[this.active], index, node.value)) {
          node.value = previous;
          return;
        }
      }
      row[key] = type === "number" ? (node.value === "" ? null : Number(node.value)) : node.value;
      if (key === "id") {
        Editing.rename_references(this.app.truss, this.active, previous, row.id);
        this.render();
      }
      this.app.modelChanged();
    };
    return node;
  }
}
