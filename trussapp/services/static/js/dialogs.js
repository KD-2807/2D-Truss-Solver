"use strict";

const MiniModal = {
  open({ title, message = "", fields = [], okLabel, cancelLabel = "", showCancel = true, onSubmit }) {
    const backdrop = document.getElementById("modal-backdrop");
    const form = document.getElementById("mini-modal");
    const titleEl = document.getElementById("modal-title");
    const fieldsEl = document.getElementById("modal-fields");
    const btnOk = document.getElementById("modal-ok");
    const btnCancel = document.getElementById("modal-cancel");

    const messageEl = document.getElementById("modal-message");
    titleEl.textContent = title;
    messageEl.textContent = message;
    messageEl.hidden = !message;
    btnOk.textContent = okLabel;
    btnCancel.textContent = cancelLabel;
    btnCancel.hidden = !showCancel;

    const inputs = {};
    const frag = document.createDocumentFragment();
    for (const f of fields) {
      const lbl = document.createElement("label");
      lbl.textContent = f.label;
      const inp = document.createElement("input");
      inp.type = f.type || "number";
      if (inp.type === "number") inp.step = "any";
      if (f.placeholder) inp.placeholder = f.placeholder;
      inp.value = f.value ?? "";
      inp.required = f.required !== false;
      lbl.appendChild(inp);
      frag.appendChild(lbl);
      inputs[f.name] = inp;
    }
    fieldsEl.replaceChildren(frag);
    backdrop.hidden = false;

    const close = () => { backdrop.hidden = true; };
    btnCancel.onclick = close;
    backdrop.onclick = (e) => { if (e.target === backdrop) close(); };
    form.onsubmit = (e) => {
      e.preventDefault();
      const out = {};
      for (const f of fields) {
        const raw = inputs[f.name].value;
        if ((f.type || "number") === "number") {
          out[f.name] = raw === "" && f.required === false ? null : Number(raw || 0);
        } else {
          out[f.name] = raw;
        }
      }
      close();
      onSubmit?.(out);
    };

    const firstInput = Object.values(inputs)[0];
    if (firstInput) { firstInput.focus(); firstInput.select(); } else btnOk.focus();
  },
};



const DialogActions = {
  promptCreateAngle(pointId) {
    MiniModal.open({
      title: this.t("cad.modal_create_angle", { id: pointId }),
      fields: [
        { name: "angle", label: this.t("cad.angle_deg"), type: "number", value: 45 },
        {
          name: "length",
          label: this.t("cad.angle_len"),
          type: "number",
          value: "",
          placeholder: this.t("cad.angle_len_placeholder"),
          required: false,
        },
      ],
      okLabel: this.t("cad.save"),
      cancelLabel: this.t("cad.cancel"),
      onSubmit: ({ angle, length }) => {
        if (length !== null && Number.isFinite(length) && length > 0) {
          this.createMemberByAngle(pointId, angle, length);
        } else {
          this.startAngleTool(pointId, angle);
        }
      },
    });
  },

  promptLoad(pointId, existing = null) {
    MiniModal.open({
      title: existing
        ? this.t("cad.modal_edit_load", { id: existing.id, point: pointId })
        : this.t("cad.modal_add_load", { id: pointId }),
      fields: [
        { name: "Fx", label: "Fx", type: "number", value: existing ? existing.Fx : 0 },
        { name: "Fy", label: "Fy", type: "number", value: existing ? existing.Fy : -10 },
      ],
      okLabel: this.t("cad.save"),
      cancelLabel: this.t("cad.cancel"),
      onSubmit: ({ Fx, Fy }) => {
        if (existing) this.updateLoad(existing.id, { Fx, Fy });
        else this.addLoad(pointId, Fx, Fy);
      },
    });
  },

  promptPoint(p) {
    MiniModal.open({
      title: this.t("cad.modal_edit_point", { id: p.id }),
      fields: [
        { name: "name", label: this.t("col.name"), type: "text", value: p.name ?? p.id },
        { name: "x", label: "X", type: "number", value: p.x },
        { name: "y", label: "Y", type: "number", value: p.y },
      ],
      okLabel: this.t("cad.save"),
      cancelLabel: this.t("cad.cancel"),
      onSubmit: ({ name, x, y }) => this.updatePoint(p.id, { name: name || p.id, x, y }),
    });
  },

};
