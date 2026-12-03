# BreachLab

Find where your agent breaks.

A prompt injection test bench for AI agents. This initial scaffold serves a
landing page and health endpoint; agent testing is not implemented yet.

## Run locally

Install Python 3.13 and uv, then run:

```sh
uv sync --frozen
uv run app.py
```

Open http://localhost:8080. Set `PORT` to use another port.
No API keys or Google credentials are needed for this starter.

## Connect Cloud Run to GitHub

1. Create a Cloud Run service and choose continuous deployment from a repository.
2. Connect `Arnavsmayan/breach-lab` and select the `main` branch.
3. Choose Dockerfile as the build type, with source directory `/` and Dockerfile
   path `Dockerfile` at the repository root.
4. Allow public access so the grader can open the app. Use container port `8080`.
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
