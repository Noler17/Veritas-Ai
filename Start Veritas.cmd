@echo off
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" set "PATH=%CD%\.venv\Scripts;%PATH%"
python -c "import webbrowser; from app import app; from werkzeug.serving import make_server; server = make_server('127.0.0.1', 0, app, threaded=True); url = f'http://127.0.0.1:{server.server_port}/'; print('Veritas AI', url); webbrowser.open(url); server.serve_forever()"
if not errorlevel 1 exit /b
echo Check Python and run python -m pip install -r requirements.txt
pause
