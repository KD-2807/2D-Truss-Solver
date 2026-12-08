from PySide6.QtCore import Qt
from PySide6.QtGui import QBrush, QColor, QPen
from PySide6.QtWidgets import QDialog, QHBoxLayout, QHeaderView, QLabel, QLineEdit, QPushButton, QScrollArea, QSizePolicy, QStyledItemDelegate, QTableWidget, QTableWidgetItem, QVBoxLayout, QWidget

from ..presentation.panels import Table
from .controller import ViewModel


STATUS_STYLE = {
    "solved": "background:#0f2a1b; color:#6ee7a0;",
    "indeterminate": "background:#2d2410; color:#f5c453;",
}
STATUS_ERROR_STYLE = "background:#321513; color:#ff9a8f;"


def _to_float(val, default: float = 0.0) -> float:
    try:
        return float(val)
    except (TypeError, ValueError):
        return default


class _RowBorderDelegate(QStyledItemDelegate):
    """Draws subtle bottom divider lines on result table rows."""

    def paint(self, painter, option, index) -> None:
        super().paint(painter, option, index)
        painter.save()
        painter.setPen(QPen(QColor("#2a3140"), 1))
        rect = option.rect
        painter.drawLine(rect.left(), rect.bottom(), rect.right(), rect.bottom())
        painter.restore()


class MiniModalDialog(QDialog):
    """Compact dark-mode modal matching MiniModal in the web UI."""

    def __init__(self, parent, title: str, fields: list[dict], ok_label: str, cancel_label: str):
        super().__init__(parent, Qt.Dialog | Qt.FramelessWindowHint)
        self.setObjectName("mini_modal")
        self.setMinimumWidth(320)
        self._fields = fields
        self._inputs: dict[str, QLineEdit] = {}

        layout = QVBoxLayout(self)
        layout.setContentsMargins(16, 14, 16, 14)
        layout.setSpacing(10)

        hdr = QLabel(title)
        hdr.setStyleSheet("font-size: 14px; font-weight: 700; color: #e6e9ef; padding: 2px 0;")
        layout.addWidget(hdr)

        for idx, f in enumerate(fields):
            lbl = QLabel(f["label"])
            lbl.setStyleSheet("font-size: 12px; color: #98a2b3; padding: 1px 0;")
            inp = QLineEdit("" if f.get("value") is None else str(f["value"]))
            if f.get("placeholder"):
                inp.setPlaceholderText(f["placeholder"])
            layout.addWidget(lbl)
            layout.addWidget(inp)
            self._inputs[f["name"]] = inp
            if idx == 0:
                inp.setFocus()
                inp.selectAll()

        actions = QHBoxLayout()
        actions.setContentsMargins(0, 6, 0, 0)
        actions.addStretch()
        btn_cancel = QPushButton(cancel_label)
        btn_ok = QPushButton(ok_label)
        btn_ok.setObjectName("primary_btn")
        btn_ok.setDefault(True)
        btn_cancel.clicked.connect(self.reject)
        btn_ok.clicked.connect(self.accept)
        actions.addWidget(btn_cancel)
        actions.addWidget(btn_ok)
        layout.addLayout(actions)

    def values(self) -> dict:
        out: dict = {}
        for f in self._fields:
            raw = self._inputs[f["name"]].text().strip()
            if f.get("type", "number") == "number":
                if raw == "" and f.get("required") is False:
                    out[f["name"]] = None
                else:
                    out[f["name"]] = _to_float(raw, 0.0)
            else:
                out[f["name"]] = raw
        return out


class ResultsView(QScrollArea):
    """Status line, issues and the result tables."""

    def __init__(self, parent=None):
        super().__init__(parent)
        self.setWidgetResizable(True)
        self._body = QWidget(objectName="results_body")
        self._layout = QVBoxLayout(self._body)
        self._layout.setAlignment(Qt.AlignTop)
        self._layout.setContentsMargins(12, 12, 12, 12)
        self._layout.setSpacing(6)
        self._row_delegate = _RowBorderDelegate(self)
        self.setWidget(self._body)

    def show_view(self, view: ViewModel) -> None:
        while self._layout.count():
            item = self._layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        status = QLabel(view.status_text)
        status.setWordWrap(True)
        status.setSizePolicy(QSizePolicy.Expanding, QSizePolicy.Fixed)
        status.setStyleSheet(
            "font-weight:600; padding:9px 10px; border-radius:8px;"
            + STATUS_STYLE.get(view.status, STATUS_ERROR_STYLE)
        )
        self._layout.addWidget(status)

        for issue in view.issues:
            label = QLabel("• " + issue)
            label.setWordWrap(True)
            label.setSizePolicy(QSizePolicy.Expanding, QSizePolicy.Fixed)
            label.setStyleSheet("color:#ff9a8f; margin-top:2px; padding:2px 0;")
            self._layout.addWidget(label)

        for table in view.tables:
            self._add_table(table)

        self._layout.addStretch(1)

    @staticmethod
    def _state_brush(text: str) -> QBrush | None:
        low = text.strip().lower()
        if low in ("kéo", "tension", "traction"):
            return QBrush(QColor("#ff7a4d"))
        if low in ("nén", "compression"):
            return QBrush(QColor("#6ea6ff"))
        if low in ("thanh 0", "zero", "zero-force", "0"):
            return QBrush(QColor("#7c8597"))
        return None

    def _add_table(self, table: Table) -> None:
        title = QLabel(table.title)
        title.setSizePolicy(QSizePolicy.Expanding, QSizePolicy.Fixed)
        title.setStyleSheet("font-weight:700; font-size:13px; color:#e6e9ef; margin-top:12px; padding:2px 0;")

        row_h = 30
        grid = QTableWidget(len(table.rows), len(table.columns))
        grid.setEditTriggers(QTableWidget.NoEditTriggers)
        grid.setSelectionMode(QTableWidget.NoSelection)
        grid.setFocusPolicy(Qt.NoFocus)
        grid.setShowGrid(False)
        grid.setItemDelegate(self._row_delegate)
        grid.setSizePolicy(QSizePolicy.Expanding, QSizePolicy.Fixed)
        grid.setStyleSheet(
            "QTableWidget { background: transparent; border: none; color: #e6e9ef; font-size: 12px; }"
            "QTableWidget::item { padding: 4px 10px 4px 0; }"
            "QHeaderView::section { background: transparent; color: #98a2b3; font-weight: 600; "
            "font-size: 12px; border: none; border-bottom: 1px solid #2a3140; padding: 5px 10px 5px 0; }"
        )
        if any(table.columns):
            grid.setHorizontalHeaderLabels(table.columns)
        else:
            grid.horizontalHeader().hide()
        grid.verticalHeader().hide()

        for r, row in enumerate(table.rows):
            grid.setRowHeight(r, row_h)
            for c, value in enumerate(row):
                cell = QTableWidgetItem(value)
                brush = self._state_brush(value)
                if brush is not None:
                    cell.setForeground(brush)
                grid.setItem(r, c, cell)

        hdr = grid.horizontalHeader()
        hdr.setDefaultAlignment(Qt.AlignLeft | Qt.AlignVCenter)
        hdr.setMinimumHeight(30)
        for c in range(len(table.columns)):
            hdr.setSectionResizeMode(c, QHeaderView.Stretch if c == len(table.columns) - 1 else QHeaderView.ResizeToContents)

        header_h = max(30, hdr.sizeHint().height()) if any(table.columns) else 0
        grid.setFixedHeight(header_h + len(table.rows) * row_h + 4)

        self._layout.addWidget(title)
        self._layout.addWidget(grid)

        if table.note:
            note = QLabel(table.note)
            note.setSizePolicy(QSizePolicy.Expanding, QSizePolicy.Fixed)
            note.setStyleSheet(
                "font-weight:600; margin-top:4px; padding:2px 0; color:" + ("#6ee7a0" if table.note_ok else "#ff9a8f")
            )
            self._layout.addWidget(note)


