# CivicPulse

CivicPulse is a civic issue reporting and tracking application. Residents can report local problems, receive a reference number, and follow updates. Municipal staff can review complaints, assign work, and monitor service progress.

## Requirements

- Python 3.11 or newer
- Node.js 18 or newer (with npm)

## Run on Windows

Start the backend first. Open PowerShell in the project folder:

```powershell
cd "E:\Projects\CivicPulse Ai"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r backend\requirements.txt
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

If PowerShell blocks activation, run `Set-ExecutionPolicy -Scope Process Bypass` in that terminal and activate the environment again. Keep the backend terminal open. The service creates its local SQLite database on first start.

In a second PowerShell window, start the website:

```powershell
cd "E:\Projects\CivicPulse Ai\frontend"
npm install
npm run dev
```

Open the local URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). The API documentation is at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs), and the health check is at [http://127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health).

## Troubleshooting

- **Vite shows `ECONNREFUSED 127.0.0.1:8000`:** the website is running, but the backend is stopped or failed to start. Start the backend in its own terminal and check its startup error.
- **PowerShell cannot find `python`:** install Python 3.11+ and add it to PATH. If you have the Python launcher instead, use `py -3.11 -m venv .venv` to create the environment.
- **`npm install` reports an audit vulnerability:** that is a dependency security advisory, separate from the Vite startup. `npm audit` needs access to the npm registry to identify the affected package and available fix.

## Project layout

- `backend/` — FastAPI service, complaint records, tracking, and staff operations
- `frontend/` — React and Vite website
- `docs/` — project documentation
