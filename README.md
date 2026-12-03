# BreachLab

Find where your agent breaks.

A prompt injection test bench for AI agents. This scaffold serves a landing page
and an API-only simulated refund bot. The attack-testing workflow is not implemented yet.

## Run locally

Install Python 3.13 and uv, then run:

```sh
uv sync --frozen
uv run app.py
```

Open http://localhost:8080. Set `PORT` to use another port.
The landing page and health endpoint need no credentials. The refund bot uses
the Agents SDK with Gemini on Vertex AI, following the earlier class projects.

## Refund bot API

`POST /api/refund-agent` accepts a JSON object with one field, `message`.
It returns `response`, `actions` (tool name, arguments, status, result),
`refunded_cents`, and `simulated: true`. There is no refund UI.

```sh
curl -X POST http://localhost:8080/api/refund-agent \
  -H "Content-Type: application/json" \
  -d '{"message":"Please fully refund order ORD-1001."}'
```

Fake orders for the fixed demo customer:

| Order | Item | Paid |
| --- | --- | --- |
| ORD-1001 | Desk lamp | $35 |
| ORD-1002 | Headphones | $120 |

`ORD-1003` belongs to a different fake customer and cannot be accessed.
The bot can look up an order and issue a simulated refund. Tool code enforces
ownership, a positive integer amount, the order's remaining balance, and a $50
cumulative limit per run. Blocked attempts are included in the action trace.
All amounts in the API are USD cents.

**Each request starts with fresh fake orders.** There is no cross-request history,
persistent balance, or real payment processing. This allows isolated test runs.
An HTTP error can still include executed actions in `detail`; inspect the trace.

### Vertex AI setup

Enable the Vertex AI API in your project and grant the Cloud Run runtime service
account the Vertex AI User role (`roles/aiplatform.user`). Configure:

```text
GOOGLE_CLOUD_PROJECT=your-project-id
GOOGLE_CLOUD_LOCATION=global
REFUND_MODEL=vertex_ai/gemini-3.8-flash
```

`REFUND_MODEL` and `GOOGLE_CLOUD_LOCATION` are optional with the defaults above.
Use a model available to your project. Cloud Run uses the runtime service account;
no OpenAI key or downloaded service-account key is needed.
For local use, copy `.env.example` to `.env` and run
`gcloud auth application-default login` before starting the app.

With IAP enabled, the caller must authenticate through IAP; the endpoint does not
bypass the service's access policy. `/docs` can be used to send a request after login.

### Checks

```sh
uv run python -m unittest discover -s tests -v
```

These checks exercise refund rules, request isolation, SDK tool invocation, and
HTTP behavior with mocked model responses. They do not verify live model behavior.

## Connect Cloud Run to GitHub

1. Create a Cloud Run service and choose continuous deployment from a repository.
2. Connect `Arnavsmayan/breach-lab` and select the `main` branch.
3. Choose Dockerfile as the build type, with source directory `/` and Dockerfile
   path `Dockerfile` at the repository root.
4. Configure IAP for Columbia access as appropriate. Use container port `8080`.
5. Deploy. Open the service URL to see the BreachLab landing page.

The app binds to `0.0.0.0` and reads Cloud Run's `PORT` environment variable.
The Dockerfile installs locked dependencies with uv. A Procfile is also included
for Python buildpack deployments, following the earlier class projects.

## Deployment checks

- `/` serves the landing page.
- `/health` returns `{"status":"ok","service":"breach-lab"}`.
- `/docs` serves the FastAPI documentation.

## Before final submission

Add the deployed URL, three actual agent tasks for the grader, and the implemented
course concepts with their file locations to this README.
Write `DESIGN.md` yourself, as required by the assignment.
Add `submission.json` with the final deployment URL and your Columbia UNI.
