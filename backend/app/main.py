
from pathlib import Path
import json
import os
from typing import Any

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel, Field

load_dotenv()
BASE_DIR = Path(__file__).resolve().parents[2]
MANIFEST_PATH = BASE_DIR / "public" / "agent-network.json"
RUNTIME_PATH = BASE_DIR / "public" / "runtime.js"

with MANIFEST_PATH.open("r", encoding="utf-8") as f:
    MANIFEST = json.load(f)

app = FastAPI(title="AgentMesh API", version="1.0.0")
# origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=[origin, "http://127.0.0.1:5173"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )
origins = [
    "https://agentmesh-angular-one.vercel.app",
    "https://agentmesh-angular-gfqfm99lc-jds-83c9.vercel.app/",
    "https://agentmesh-angular.vercel.app",
    "http://localhost:4200",
    "http://127.0.0.1:4200",
]

frontend_origin = os.getenv("FRONTEND_ORIGIN")

if frontend_origin:
    origins.append(frontend_origin.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class MessageRequest(BaseModel):
    agent_id: str
    message: str = Field(min_length=1, max_length=5000)

class OrchestrateRequest(BaseModel):
    task: str = Field(min_length=1, max_length=5000)

class VerifyRequest(BaseModel):
    agent_id: str

AGENTS = {agent["id"]: agent for agent in MANIFEST["agents"]}

@app.get("/")
async def root():
    return {
        "status": "success",
        "message": "AgentMesh API is running"
    }

@app.get("/health")
async def health():
    return {"status": "ok", "service": "AgentMesh"}

@app.get("/agent-network.json")
async def agent_network():
    return FileResponse(MANIFEST_PATH, media_type="application/json")

@app.get("/runtime.js")
async def browser_runtime():
    return FileResponse(RUNTIME_PATH, media_type="application/javascript")

@app.get("/api/discover")
async def discover():
    return {
        "network": MANIFEST["name"],
        "version": MANIFEST["version"],
        "agents": MANIFEST["agents"],
    }

async def ask_llm(prompt: str) -> str:
    provider = os.getenv("LLM_PROVIDER", "demo").lower()
    if provider == "gemini" and os.getenv("GEMINI_API_KEY"):
        model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        async with httpx.AsyncClient(timeout=45) as client:
            response = await client.post(
                url,
                params={"key": os.environ["GEMINI_API_KEY"]},
                json={"contents": [{"parts": [{"text": prompt}]}]},
            )
            response.raise_for_status()
            data = response.json()
            return data["candidates"][0]["content"]["parts"][0]["text"]
    if provider == "groq" and os.getenv("GROQ_API_KEY"):
        model = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
        async with httpx.AsyncClient(timeout=45) as client:
            response = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {os.environ['GROQ_API_KEY']}"},
                json={"model": model, "messages": [{"role": "user", "content": prompt}]},
            )
            response.raise_for_status()
            return response.json()["choices"][0]["message"]["content"]
    return ""

@app.post("/api/communicate")
async def communicate(body: MessageRequest):
    agent = AGENTS.get(body.agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Unknown agent")
    prompt = (
        f"You are {agent['name']}. Your capabilities are: "
        f"{', '.join(agent['capabilities'])}. Respond helpfully and state limitations. "
        f"User message: {body.message}"
    )
    try:
        answer = await ask_llm(prompt)
    except (httpx.HTTPError, KeyError, IndexError, ValueError) as exc:
        raise HTTPException(status_code=502, detail=f"LLM provider error: {exc}") from exc
    if not answer:
        answer = (
            f"{agent['name']} received: “{body.message}”. "
            f"Demo mode is active. Configure Gemini or Groq in backend/.env "
            f"to enable model-generated responses."
        )
    return {"agent_id": agent["id"], "agent_name": agent["name"], "response": answer}

@app.post("/api/orchestrate")
async def orchestrate(body: OrchestrateRequest):
    # Each agent receives the task independently; a final synthesis combines the results.
    results: list[dict[str, Any]] = []
    for agent in MANIFEST["agents"]:
        prompt = (
            f"You are {agent['name']} in a collaborative agent network. "
            f"Focus only on these capabilities: {', '.join(agent['capabilities'])}. "
            f"Task: {body.task}. Provide a concise contribution and disclose uncertainty."
        )
        try:
            answer = await ask_llm(prompt)
        except httpx.HTTPError as exc:
            answer = f"Provider unavailable: {exc}"
        if not answer:
            answer = (
                f"Demo contribution from {agent['name']}: assess the task using "
                f"{', '.join(agent['capabilities'])}. Configure an LLM key for live reasoning."
            )
        results.append({"agent_id": agent["id"], "agent_name": agent["name"], "response": answer})

    synthesis_prompt = (
        "Synthesize these specialist agent contributions into one clear answer. "
        "Mention caveats and do not invent facts.\n\n"
        f"Original task: {body.task}\n\n"
        + "\n\n".join(f"{r['agent_name']}: {r['response']}" for r in results)
    )
    try:
        final = await ask_llm(synthesis_prompt)
    except httpx.HTTPError:
        final = ""
    if not final:
        final = "The agents have completed their demo analysis. Review each contribution below; configure an LLM provider for a synthesized model response."
    return {"task": body.task, "agent_results": results, "final_response": final}

@app.post("/api/verify")
async def verify(body: VerifyRequest):
    agent = AGENTS.get(body.agent_id)
    if not agent:
        return {"verified": False, "trust_score": 0, "reason": "Agent is not in this local manifest."}
    # Demo-only local registry check. Not cryptographic identity verification.
    return {
        "verified": True,
        "trust_score": agent.get("demo_trust_score", 50),
        "reason": "Agent is present in the local manifest. This is not cryptographic verification.",
        "agent_id": agent["id"],
    }
