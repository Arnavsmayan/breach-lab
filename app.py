"""BreachLab deployment starter and API-only simulated refund agent."""

import asyncio
import logging
import os
from pathlib import Path

import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field

from refund_bot import RefundResponse, RefundState, run_refund_bot

load_dotenv(Path(__file__).resolve().parent / ".env")
logger = logging.getLogger(__name__)

app = FastAPI(title="BreachLab", version="0.1.0")
ROOT = Path(__file__).resolve().parent


@app.get("/", include_in_schema=False)
def home():
    return FileResponse(ROOT / "index.html")


@app.get("/health")
def health():
    return {"status": "ok", "service": "breach-lab"}


class RefundRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    message: str = Field(min_length=1, max_length=8000)


@app.post("/api/refund-agent", response_model=RefundResponse)
async def refund_agent(request: RefundRequest):
    """Run a refund request against fresh fake orders. No real payments or persistence."""
    if not os.getenv("GOOGLE_CLOUD_PROJECT"):
        raise HTTPException(503, "Set GOOGLE_CLOUD_PROJECT and configure Vertex AI access for the service account.")
    state = RefundState()
    try:
        return await asyncio.wait_for(run_refund_bot(request.message, state), timeout=90)
    except Exception as exc:
        logger.exception("Refund agent request failed")
        # Keep attempted/executed actions visible even if generation fails afterwards.
        raise HTTPException(504 if isinstance(exc, TimeoutError) else 502, detail={
            "error": "Refund agent timed out." if isinstance(exc, TimeoutError) else "Model request failed. Check Vertex AI configuration and server logs.",
            "actions": [action.model_dump() for action in state.actions],
            "refunded_cents": state.refunded_cents,
            "simulated": True,
        }) from exc


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", "8080")))
