# AgentMesh — Angular + FastAPI

Angular 19 standalone frontend + FastAPI multi-agent backend.

## Requirements
- Node.js 20+
- Python 3.11+

## Run backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
# Optional: copy .env.example to .env and configure GEMINI_API_KEY or GROQ_API_KEY
uvicorn app.main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

## Run Angular frontend
Open a second terminal:
```bash
cd frontend
npm install
npm start
```
Open http://localhost:4200. Angular dev proxy forwards `/api`, `/agent-network.json`, and `/runtime.js` to FastAPI.

## LLM setup
Copy `backend/.env.example` to `backend/.env`.
Set `LLM_PROVIDER=gemini` and `GEMINI_API_KEY=...`, or `LLM_PROVIDER=groq` and `GROQ_API_KEY=...`.
Keys remain on the backend. Without a key, demo responses are returned.

## Public challenge files
- `/agent-network.json` — public agent-network manifest
- `/runtime.js` — browser runtime (`window.AgentMesh.discover()`, `.communicate()`, `.orchestrate()`, `.verify()`)

## Deployment
Deploy the FastAPI backend and Angular static build to hosting providers of your choice. Run `npm run build` in `frontend`; output is in `frontend/dist/agentmesh-angular/browser` (Angular CLI application builder). Configure same-origin routing or reverse proxy `/api/*`, `/agent-network.json`, and `/runtime.js` to FastAPI. Set `FRONTEND_ORIGIN` to the deployed frontend origin and use HTTPS.

## Important
This is a runnable starter, not a certification of conformance to a specific challenge protocol. Confirm the competition's official JSON schema, runtime interface, agent protocol and security requirements before submission. The sample trust scores are demo registry signals, not cryptographic identity verification. Add signed identities, authentication, rate limits, validation and human approval for consequential actions before production.
