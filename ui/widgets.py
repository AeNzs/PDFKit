"""Reusable widgets: drag-drop path picker, watermark table, and worker thread."""

from __future__ import annotations

import os
from typing import Any, Callable, Optional

from PySide6.QtCore import Qt, QThread, Signal
from PySide6.QtGui import QColor, QDragEnterEvent, QDropEvent, QFont, QPainter
from PySide6.QtWidgets import (
    QFileDialog,
    QHBoxLayout,
    QLabel,
    QLineEdit,
    QPushButton,
    QTableWidget,
    QWidget,
)

from core.i18n import WATERMARK_TEXT


class WorkerThread(QThread):
    """Run blocking file/PDF jobs off the UI thread."""

    log_signal = Signal(str)
    progress_signal = Signal(int, int)
    finished_signal = Signal(object)
    error_signal = Signal(str)

    def __init__(self, fn: Callable[..., Any], *args: Any, **kwargs: Any) -> None:
        super().__init__()
        self._fn = fn
        self._args = args
        self._kwargs = kwargs

    def run(self) -> None:
        try:
            result = self._fn(
                *self._args,
                log=self.log_signal.emit,
                progress=self.progress_signal.emit,
                **self._kwargs,
            )
            self.finished_signal.emit(result)
        except Exception as exc:
            self.error_signal.emit(str(exc))


class DropPathEdit(QLineEdit):
    """Line edit that accepts file or folder drag-and-drop."""

    path_changed = Signal(str)

    def __init__(
        self,
        accept_dirs: bool = False,
        accept_files: bool = True,
        extensions: tuple[str, ...] = (),
    ) -> None:
        super().__init__()
        self._accept_dirs = accept_dirs
        self._accept_files = accept_files
        self._extensions = tuple(ext.lower() for ext in extensions)
        self.setAcceptDrops(True)
        self.setProperty("mono", True)

    def dragEnterEvent(self, event: QDragEnterEvent) -> None:
        if event.mimeData().hasUrls():
            urls = event.mimeData().urls()
            if urls and urls[0].isLocalFile():
                path = urls[0].toLocalFile()
                if self._accept_dirs and os.path.isdir(path):
                    event.acceptProposedAction()
                    return
                if self._accept_files and os.path.isfile(path):
                    if not self._extensions or path.lower().endswith(self._extensions):
                        event.acceptProposedAction()
                        return
        event.ignore()

    def dropEvent(self, event: QDropEvent) -> None:
        urls = event.mimeData().urls()
        if urls and urls[0].isLocalFile():
            path = urls[0].toLocalFile()
            self.setText(path)
            self.path_changed.emit(path)


class PathPickerRow(QWidget):
    """Label + drag-drop path input + browse button (supports file, dir, or Option A pdf_any)."""

    path_changed = Signal(str)

    def __init__(
        self,
        label_text: str,
        mode: str = "file",
        file_filter: str = "All Files (*.*)",
        dialog_title: str = "Select",
        placeholder: str = "",
        extensions: tuple[str, ...] = (),
        parent: Optional[QWidget] = None,
    ) -> None:
        super().__init__(parent)
        self._mode = mode
        self._file_filter = file_filter
        self._dialog_title = dialog_title
        self._folder_dialog_title = dialog_title

        layout = QHBoxLayout(self)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.setSpacing(6)

        self.label = QLabel(label_text)
        self.label.setObjectName("FieldLabel")
        self.label.setFixedWidth(130)

        accept_dirs = mode in ("dir", "pdf_any")
        accept_files = mode in ("file", "pdf_any")
        self.edit = DropPathEdit(
            accept_dirs=accept_dirs,
            accept_files=accept_files,
            extensions=extensions,
        )
        self.edit.setPlaceholderText(placeholder)
        self.edit.textChanged.connect(self.path_changed.emit)

        layout.addWidget(self.label)
        layout.addWidget(self.edit, 1)

        if mode == "pdf_any":
            self.file_btn = QPushButton("File")
            self.file_btn.setCursor(Qt.PointingHandCursor)
            self.file_btn.setFixedWidth(56)
            self.file_btn.clicked.connect(self._browse_file)

            self.folder_btn = QPushButton("Folder")
            self.folder_btn.setCursor(Qt.PointingHandCursor)
            self.folder_btn.setFixedWidth(64)
            self.folder_btn.clicked.connect(self._browse_folder)

            self.browse_btn = self.file_btn
            layout.addWidget(self.file_btn)
            layout.addWidget(self.folder_btn)
        else:
            self.file_btn = None
            self.folder_btn = None
            self.browse_btn = QPushButton("Browse...")
            self.browse_btn.setCursor(Qt.PointingHandCursor)
            self.browse_btn.setFixedWidth(88)
            self.browse_btn.clicked.connect(self._browse)
            layout.addWidget(self.browse_btn)

    def _start_dir(self) -> str:
        current = self.path()
        return current if os.path.isdir(current) else (os.path.dirname(current) if current else "")

    def _browse_file(self) -> None:
        selected, _ = QFileDialog.getOpenFileName(
            self, self._dialog_title, self._start_dir(), self._file_filter
        )
        if selected:
            self.set_path(selected)

    def _browse_folder(self) -> None:
        selected = QFileDialog.getExistingDirectory(
            self, self._folder_dialog_title, self._start_dir()
        )
        if selected:
            self.set_path(selected)

    def _browse(self) -> None:
        if self._mode == "dir":
            self._browse_folder()
        else:
            self._browse_file()

    def path(self) -> str:
        return self.edit.text().strip()

    def set_path(self, value: str) -> None:
        self.edit.setText(value)

    def set_texts(self, label_text: str, browse_text: str, placeholder: str, dialog_title: str) -> None:
        self.label.setText(label_text)
        self.browse_btn.setText(browse_text)
        self.edit.setPlaceholderText(placeholder)
        self._dialog_title = dialog_title

    def set_any_texts(
        self,
        label_text: str,
        file_btn_text: str,
        folder_btn_text: str,
        placeholder: str,
        file_title: str,
        folder_title: str,
    ) -> None:
        self.label.setText(label_text)
        if self.file_btn is not None:
            self.file_btn.setText(file_btn_text)
        if self.folder_btn is not None:
            self.folder_btn.setText(folder_btn_text)
        self.edit.setPlaceholderText(placeholder)
        self._dialog_title = file_title
        self._folder_dialog_title = folder_title


class WatermarkTableWidget(QTableWidget):
    """Fluent-styled QTableWidget with a subtle 'by 许开能' watermark painted onto the viewport."""

    def __init__(self, rows: int = 0, columns: int = 0, parent: Optional[QWidget] = None) -> None:
        super().__init__(rows, columns, parent)
        self._watermark_text = WATERMARK_TEXT
        self._dark_mode = False
        self.setShowGrid(False)
        self.verticalHeader().setDefaultSectionSize(34)
        self.horizontalHeader().setHighlightSections(False)

    def set_dark_mode(self, dark: bool) -> None:
        self._dark_mode = dark
        self.viewport().update()

    def paintEvent(self, event) -> None:
        super().paintEvent(event)
        painter = QPainter(self.viewport())
        painter.setRenderHint(QPainter.Antialiasing)
        painter.setRenderHint(QPainter.TextAntialiasing)

        font = QFont("Microsoft YaHei UI", 26)
        font.setItalic(True)
        font.setBold(True)
        painter.setFont(font)

        color = QColor(242, 240, 235, 22) if self._dark_mode else QColor(28, 30, 33, 22)
        painter.setPen(color)

        rect = self.viewport().rect()
        painter.drawText(rect.adjusted(0, 0, -18, -14), Qt.AlignRight | Qt.AlignBottom, self._watermark_text)
        painter.end()
