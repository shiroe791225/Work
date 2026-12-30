@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo First run: installing packages, please wait...
  py -3 -m venv .venv || python -m venv .venv || goto :nopython
)
".venv\Scripts\python.exe" -c "import flask, cv2, pdfplumber, pypdfium2, openpyxl, onnxruntime, rapidocr" 2>nul || ".venv\Scripts\python.exe" -m pip install -r requirements.txt || goto :failed
".venv\Scripts\python.exe" -m pdf_compare web
pause
exit /b
:nopython
echo Python 3.11 or newer is required: https://www.python.org/downloads/
pause
exit /b 1
:failed
echo Package installation failed. Check the network connection and run again.
pause
exit /b 1
