"""Build the context menu for the current canvas hit and selection."""
from PySide6.QtCore import QPoint, Qt
from PySide6.QtGui import QGuiApplication
from PySide6.QtWidgets import QFrame, QHBoxLayout, QLabel, QPushButton, QVBoxLayout

from .canvas import fmt_num
from .widgets import _to_float

SUPPORT_KINDS = ["pin", "roller_y", "roller_x"]


class ContextMenuPopup(QFrame):
    """Floating right-click menu matching the web UI's ContextMenu card."""

    def __init__(self, parent=None):
        super().__init__(parent, Qt.Popup | Qt.FramelessWindowHint)
        self.setObjectName("ctx_menu")
        self._layout = QVBoxLayout(self)
        self._layout.setContentsMargins(6, 6, 6, 6)
        self._layout.setSpacing(2)

    def popup_entries(self, global_pos: QPoint, entries: list[dict]) -> None:
        while self._layout.count():
            item = self._layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()
            elif item.layout():
                while item.layout().count():
                    sub = item.layout().takeAt(0)
                    if sub.widget():
                        sub.widget().deleteLater()

        for entry in entries:
            if entry.get("sep"):
                sep = QFrame()
                sep.setProperty("class", "ctx_sep")
                self._layout.addWidget(sep)
            elif "title" in entry:
                lbl = QLabel(entry["title"].upper())
                lbl.setProperty("class", "ctx_title")
                self._layout.addWidget(lbl)
            elif "pills" in entry:
                row = QHBoxLayout()
                row.setContentsMargins(4, 2, 4, 2)
                row.setSpacing(5)
                for p in entry["pills"]:
                    btn = QPushButton(p["label"])
                    btn.setProperty("class", "ctx_pill_active" if p.get("active") else "ctx_pill")
                    act = p["action"]
                    btn.clicked.connect(lambda _chk=False, fn=act: (self.hide(), fn()))
                    row.addWidget(btn, 1)
                self._layout.addLayout(row)
            else:
                act = entry["action"]
                label_text = entry["label"]
                if entry.get("meta"):
                    label_text = f"{label_text}    {entry['meta']}"
                btn = QPushButton(label_text)
                btn.setProperty("class", "ctx_item_danger" if entry.get("danger") else "ctx_item")
                btn.clicked.connect(lambda _chk=False, fn=act: (self.hide(), fn()))
                self._layout.addWidget(btn)

        self.adjustSize()
        screen = QGuiApplication.screenAt(global_pos) or QGuiApplication.primaryScreen()
        geo = screen.availableGeometry()
        pad = 8
        x = max(geo.left() + pad, min(global_pos.x(), geo.right() - self.width() - pad))
        y = max(geo.top() + pad, min(global_pos.y(), geo.bottom() - self.height() - pad))
        self.move(x, y)
        self.show()


class ContextMenuBuilder:
    def __init__(self, window):
        self.window = window
        self.popup = ContextMenuPopup(window)

    def _append_selection_entries(self, items: list[dict], seed_nodes: set[str] | None = None,
                                  seed_members: set[str] | None = None) -> None:
        sub = self.window._extract_subgraph(seed_nodes, seed_members)
        if not sub["points"]:
            return
        ct = self.window.controller.cad_t
        items.extend([
            {"sep": True},
            {"title": ct("cad.sel_title", n=len(sub["points"]), m=len(sub["members"]))},
            {"label": ct("cad.copy_interactive"), "action": lambda: self.window._start_copy_interactive(seed_nodes, seed_members)},
            {"label": ct("cad.copy_offset"), "action": lambda: self.window._prompt_copy_offset(seed_nodes, seed_members)},
            {"label": ct("cad.mirror_v"), "action": lambda: self.window._start_mirror("vertical", seed_nodes, seed_members)},
            {"label": ct("cad.mirror_h"), "action": lambda: self.window._start_mirror("horizontal", seed_nodes, seed_members)},
            {"label": ct("cad.mirror_2pt"), "action": lambda: self.window._start_mirror("two_point", seed_nodes, seed_members)},
        ])

    def open(self, hit: dict, global_pos: QPoint) -> None:
        ct = self.window.controller.cad_t
        kind = hit["kind"]

        if kind == "non_overview":
            self.popup.popup_entries(global_pos, [
                {"label": ct("cad.back_overview"), "action": self.window.controller.back},
                {"label": ct("cad.reset_view"), "action": self.window.canvas.fit_bounds},
            ])
            return

        data = self.window.editors.to_dict()

        if kind == "empty":
            self._empty_menu(hit, global_pos, data)
        elif kind == "joint":
            self._joint_menu(hit, global_pos, data)
        elif kind == "member":
            self._member_menu(hit, global_pos, data)

    def _empty_menu(self, hit, global_pos, data):
        ct = self.window.controller.cad_t
        x, y = hit["x"], hit["y"]
        sx, sy = fmt_num(x, 3), fmt_num(y, 3)
        items: list[dict] = [
            {"title": ct("cad.empty_title", x=sx, y=sy)},
            {"label": ct("cad.add_point", x=sx, y=sy), "action": lambda: self.window._add_node(x, y)},
        ]
        if data.get("points"):
            items.append({"label": ct("cad.select_all"), "action": self.window._shortcut_select_all})
        if self.window.canvas.selected_nodes or self.window.canvas.selected_members:
            self._append_selection_entries(items)
            items.extend([
                {"label": ct("cad.del_selected"), "danger": True, "action": self.window._delete_selection},
                {"label": ct("cad.clear_sel"), "action": self.window.canvas.clear_selection},
            ])
        items.extend([
            {"sep": True},
            {"label": ct("cad.reset_view"), "action": self.window.canvas.fit_bounds},
        ])
        self.popup.popup_entries(global_pos, items)

    def _joint_menu(self, hit, global_pos, data):
        ct = self.window.controller.cad_t
        pid = hit["id"]
        pt_row = next((p for p in data.get("points", []) if p.get("id") == pid), None)
        if not pt_row:
            return
        px, py = _to_float(pt_row.get("x")), _to_float(pt_row.get("y"))
        in_multi = pid in self.window.canvas.selected_nodes and (
            len(self.window.canvas.selected_nodes) + len(self.window.canvas.selected_members) > 1
        )
        loads = [l for l in data.get("loads", []) if l.get("point") == pid]
        support = next((s for s in data.get("supports", []) if s.get("point") == pid), None)

        items = [
            {"title": ct("cad.node_title", id=pid, x=fmt_num(px, 3), y=fmt_num(py, 3))},
            {"label": ct("cad.connect_member"), "action": lambda: self.window._start_connect(pid)},
            {"label": ct("cad.create_angle"), "action": lambda: self.window._prompt_create_angle(pid)},
            {"label": ct("cad.add_load"), "action": lambda: self.window._prompt_load(pid)},
        ]

        if loads:
            items.append({"sep": True})
            for l in loads:
                vec = f"({fmt_num(_to_float(l.get('Fx')), 2)}, {fmt_num(_to_float(l.get('Fy')), 2)})"
                lid = l["id"]
                items.append({
                    "label": ct("cad.edit_load", id=lid),
                    "meta": vec,
                    "action": lambda row=dict(l): self.window._prompt_load(pid, row),
                })
                items.append({
                    "label": ct("cad.del_load", id=lid),
                    "danger": True,
                    "action": lambda target_lid=lid: self.window._delete_load(target_lid),
                })

        items.extend([
            {"sep": True},
            {"title": ct("cad.support_label")},
            {
                "pills": [
                    {
                        "label": self.window.controller.t(f"support.{sk}"),
                        "active": support is not None and support.get("type") == sk,
                        "action": lambda k=sk: self.window._set_support(pid, k),
                    }
                    for sk in SUPPORT_KINDS
                ]
            },
        ])
        if support:
            items.append({
                "label": ct("cad.del_support", id=support["id"]),
                "danger": True,
                "action": lambda: self.window._delete_support_by_point(pid),
            })

        if in_multi:
            self._append_selection_entries(items)
        else:
            self._append_selection_entries(items, {pid}, set())

        items.extend([
            {"sep": True},
            {"label": ct("cad.edit_point"), "action": lambda row=dict(pt_row): self.window._prompt_point(row)},
            {"label": ct("cad.inspect_node"), "action": lambda: self.window.controller.select("joint", pid)},
            {
                "label": ct("cad.del_selected") if in_multi else ct("cad.del_node", id=pid),
                "danger": True,
                "action": self.window._delete_selection if in_multi else (lambda: self.window._delete_node(pid)),
            },
        ])
        self.popup.popup_entries(global_pos, items)

    def _member_menu(self, hit, global_pos, data):
        ct = self.window.controller.cad_t
        mid = hit["id"]
        mb_row = next((m for m in data.get("members", []) if m.get("id") == mid), None)
        if not mb_row:
            return
        in_multi = mid in self.window.canvas.selected_members and (
            len(self.window.canvas.selected_nodes) + len(self.window.canvas.selected_members) > 1
        )
        mats = data.get("materials", [])
        items = [
            {"title": ct("cad.member_title", id=mid, a=mb_row.get("start_point", ""), b=mb_row.get("end_point", ""))},
            {"label": ct("cad.inspect_member"), "action": lambda: self.window.controller.select("member", mid)},
        ]
        if len(mats) > 1:
            items.extend([
                {"sep": True},
                {"title": ct("cad.material_label")},
                {
                    "pills": [
                        {
                            "label": mat["id"],
                            "active": mb_row.get("material") == mat["id"],
                            "action": lambda mat_id=mat["id"]: self.window._set_member_material(mid, mat_id),
                        }
                        for mat in mats
                    ]
                },
            ])
        if in_multi:
            self._append_selection_entries(items)
        else:
            self._append_selection_entries(items, set(), {mid})
        items.extend([
            {"sep": True},
            {"label": f"{self.window.controller.t('col.name')}…", "action": lambda row=dict(mb_row): self.window._prompt_member(row)},
            {
                "label": ct("cad.del_selected") if in_multi else ct("cad.del_member", id=mid),
                "danger": True,
                "action": self.window._delete_selection if in_multi else (lambda: self.window._delete_member(mid)),
            },
        ])
        self.popup.popup_entries(global_pos, items)
