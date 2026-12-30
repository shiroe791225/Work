"""本機網頁介面。只綁定 127.0.0.1,檔案不會離開這台電腦。"""

from __future__ import annotations

import io
import logging
import shutil
import threading
import uuid
import webbrowser
import zipfile
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

from flask import Flask, abort, jsonify, redirect, render_template, request, send_file, send_from_directory, url_for

from .pipeline import Options, run
from .reader import PdfDocument, PdfReadError

log = logging.getLogger(__name__)


@dataclass
class Job:
    folder: Path
    status: str = "running"  # running / done / error
    message: str = "排隊中"


def create_app(output_root: str | Path = "output") -> Flask:
    app = Flask(__name__)
    app.config["TRUSTED_HOSTS"] = ["127.0.0.1", "localhost"]  # 阻擋 DNS rebinding
    root = Path(output_root).resolve()
    jobs: dict[str, Job] = {}
    lock = threading.Lock()  # pdfium 非執行緒安全，一次只跑一個工作

    def work(job: Job, names: list[str], options: Options) -> None:
        documents: list[PdfDocument] = []

        def progress(message: str) -> None:
            job.message = message

        with lock:
            try:
                for i, name in enumerate(names):
                    progress(f"讀取 {name}")
                    documents.append(PdfDocument(job.folder / "input" / f"{i}.pdf", name))
                run(documents[0], documents[1:], job.folder, options, progress)
                job.status = "done"
            except PdfReadError as exc:
                job.status, job.message = "error", str(exc)
            except Exception as exc:
                log.exception("比對失敗")
                job.status, job.message = "error", f"比對失敗：{exc}"
            finally:
                for document in documents:
                    document.close()
                shutil.rmtree(job.folder / "input", ignore_errors=True)

    @app.get("/")
    def index():
        return render_template("index.html")

    @app.post("/compare")
    def compare():
        # 阻擋其他網站以表單送入工作
        origin = request.headers.get("Origin")
        if origin and origin != request.host_url.rstrip("/"):
            abort(403)
        base = request.files.get("base")
        others = [f for f in request.files.getlist("others") if f.filename]
        if not base or not base.filename or not others:
            return render_template("index.html", error="請選擇一份基準版與至少一份比對版 PDF。"), 400
        try:
            options = Options(
                dpi=int(request.form.get("dpi", 150)),
                pixel_tolerance=int(request.form.get("pixel_tolerance", 2)),
                quantity_tolerance=float(request.form.get("qty_tolerance") or 0) / 100,
                pairing="order" if request.form.get("pairing") == "order" else "auto",
                ocr=request.form.get("ocr", "auto"),
            )
            if not (50 <= options.dpi <= 600 and 0 <= options.pixel_tolerance <= 10
                    and 0 <= options.quantity_tolerance <= 1 and options.ocr in ("auto", "all", "off")):
                raise ValueError
        except ValueError:
            return render_template("index.html", error="參數格式不正確。"), 400

        job_id = f"{datetime.now():%Y%m%d-%H%M%S}-{uuid.uuid4().hex[:6]}"
        job = Job(root / job_id)
        (job.folder / "input").mkdir(parents=True)
        files = [base, *others]
        for i, file in enumerate(files):
            file.save(job.folder / "input" / f"{i}.pdf")
        jobs[job_id] = job
        names = [Path(f.filename.replace("\\", "/")).name for f in files]
        threading.Thread(target=work, args=(job, names, options), daemon=True).start()
        return redirect(url_for("status", job_id=job_id))

    def find(job_id: str) -> Job:
        return jobs.get(job_id) or abort(404)

    @app.get("/jobs/<job_id>")
    def status(job_id: str):
        return render_template("status.html", job=find(job_id), job_id=job_id)

    @app.get("/jobs/<job_id>/state")
    def state(job_id: str):
        job = find(job_id)
        return jsonify(status=job.status, message=job.message)

    @app.get("/jobs/<job_id>/files/<path:name>")
    def files(job_id: str, name: str):
        return send_from_directory(find(job_id).folder, name)

    @app.get("/jobs/<job_id>/report.zip")
    def download(job_id: str):
        job = find(job_id)
        if job.status != "done":
            abort(404)
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
            for path in sorted(job.folder.rglob("*")):
                if path.is_file():
                    archive.write(path, path.relative_to(job.folder))
        buffer.seek(0)
        return send_file(buffer, mimetype="application/zip", as_attachment=True, download_name=f"比對報告-{job_id}.zip")

    return app


def serve(port: int, open_browser: bool) -> None:
    url = f"http://127.0.0.1:{port}/"
    print(f"PDF 比對工具：{url}(按 Ctrl+C 結束)")
    if open_browser:
        threading.Timer(1, webbrowser.open, [url]).start()
    create_app().run(host="127.0.0.1", port=port, threaded=True)
