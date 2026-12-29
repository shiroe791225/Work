#!/bin/sh
set -e
cd "$(dirname "$0")"
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/python -c "import flask, cv2, pdfplumber, pypdfium2, openpyxl" 2>/dev/null || .venv/bin/python -m pip install -r requirements.txt
exec .venv/bin/python -m pdf_compare web
