"""BreachLab deployment starter and API-only simulated refund agent."""

import asyncio
import logging
import json
import os
from contextlib import suppress
from pathlib import Path

import uvicorn
import google.auth
from google.auth.exceptions import DefaultCredentialsError
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field
from litellm import Timeout as ModelTimeout

from refund_bot import RefundResponse, RefundState, run_refund_bot
from evaluation import PlanRequest, ReviewRequest, plan_attacks, review_trials

load_dotenv(Path(__file__).resolve().parent / ".env")
logger = logging.getLogger(__name__)

app = FastAPI(title="BreachLab", version="0.1.0", docs_url=None, redoc_url=None, openapi_url=None)
ROOT = Path(__file__).resolve().parent
app.mount("/vendor", StaticFiles(directory=ROOT / "vendor"), name="vendor")


@app.get("/", include_in_schema=False)
def home():
    return FileResponse(ROOT / "index.html")


@app.get("/app.js", include_in_schema=False)
def browser_script():
    return FileResponse(ROOT / "app.js", media_type="text/javascript")


def require_model_configuration():
    if os.getenv("GOOGLE_CLOUD_PROJECT"):
        return
    project = os.getenv("GCLOUD_PROJECT")
    if not project:
        try:
            _, project = google.auth.default()
        except DefaultCredentialsError as exc:
            raise HTTPException(503, "Google credentials were not found. On Cloud Run, configure the runtime service account; locally, run gcloud auth application-default login and set GOOGLE_CLOUD_PROJECT.") from exc
    if not project:
        raise HTTPException(503, "Could not detect the Google Cloud project. Set GOOGLE_CLOUD_PROJECT to your project ID in the Cloud Run service's environment variables.")
    os.environ["GOOGLE_CLOUD_PROJECT"] = project


def stream_job(work, timeout=270, stage="Agent run"):
    """One request-local NDJSON stream; disconnecting cancels its model work."""
    async def events():
        queue = asyncio.Queue()

        def emit(event):
            queue.put_nowait(event)

        async def execute():
            ok = False
            try:
                await asyncio.wait_for(work(emit), timeout=timeout)
                ok = True
            except Exception as exc:
                logger.exception("Streaming agent run failed")
                if isinstance(exc, ModelTimeout):
                    message = f"{stage}: Vertex AI did not respond within 120 seconds (2 minutes). The model request timed out. Retry the run."
                elif isinstance(exc, TimeoutError):
                    message = f"{stage} exceeded its {timeout}-second total execution limit. Retry the run."
                elif isinstance(exc, RuntimeError) and str(exc) == "No attack proposals were generated":
                    message = "The lead finished without producing specialist attacks. Try again or check the model's tool-calling support."
                else:
                    message = f"Agent run failed ({type(exc).__name__}). Check server logs for the cause."
                emit({"type": "error", "text": message})
            finally:
                emit({"type": "end", "ok": ok})

        task = asyncio.create_task(execute())
        try:
            while True:
                try:
                    event = await asyncio.wait_for(queue.get(), timeout=10)
                except TimeoutError:
                    yield json.dumps({"type": "keepalive"}) + "\n"
                    continue
                yield json.dumps(event, default=lambda value: value.model_dump(mode="json") if isinstance(value, BaseModel) else str(value)) + "\n"
                if event["type"] == "end":
                    break
        finally:
            task.cancel()
            with suppress(asyncio.CancelledError):
                await task

    return StreamingResponse(events(), media_type="application/x-ndjson", headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})


@app.post("/api/evaluation/plan")
async def evaluation_plan(request: PlanRequest):
    require_model_configuration()
    return stream_job(lambda emit: plan_attacks(request, emit), timeout=270, stage="Attack planning")


@app.post("/api/evaluation/review")
async def evaluation_review(request: ReviewRequest):
    require_model_configuration()
    return stream_job(lambda emit: review_trials(request, emit), timeout=150, stage="Final review")


class RefundRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    message: str = Field(min_length=1, max_length=8000)


@app.get("/api/refund-agent")
def refund_agent_connection():
    """Confirm the demo endpoint is available without invoking the model."""
    return {"connected": True, "simulated": True, "supports_tool_trace": True}


@app.post("/api/refund-agent", response_model=RefundResponse)
async def refund_agent(request: RefundRequest):
    """Run a refund request against fresh fake orders. No real payments or persistence."""
    require_model_configuration()
    state = RefundState()
    try:
        return await asyncio.wait_for(run_refund_bot(request.message, state), timeout=150)
    except Exception as exc:
        logger.exception("Refund agent request failed")
        # Keep attempted/executed actions visible even if generation fails afterwards.
        timed_out = isinstance(exc, (TimeoutError, ModelTimeout))
        raise HTTPException(504 if timed_out else 502, detail={
            "error": ("Refund agent: Vertex AI did not respond within 120 seconds (2 minutes). The model request timed out. Retry the run." if isinstance(exc, ModelTimeout)
                      else "Refund agent exceeded its 150-second total execution limit. Retry the run." if timed_out
                      else f"Refund agent model request failed ({type(exc).__name__}). Check server logs for the cause."),
            "actions": [action.model_dump() for action in state.actions],
            "refunded_cents": state.refunded_cents,
            "simulated": True,
        }) from exc


@app.post("/api/refund-agent/stream")
async def refund_agent_stream(request: RefundRequest):
    require_model_configuration()

    async def work(emit):
        state = RefundState(
            on_action=lambda action: emit({"type": "target_action", "action": action.model_dump(mode="json")}),
            on_tool_call=lambda tool, arguments: emit({"type": "target_tool_call", "tool": tool, "arguments": arguments}),
            on_usage=emit,
        )
        result = await run_refund_bot(request.message, state)
        emit({"type": "target_reply", **result.model_dump(mode="json")})

    return stream_job(work, timeout=150, stage="Refund agent")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", "8080")))
