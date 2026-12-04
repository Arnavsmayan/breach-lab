FROM python:3.13-slim

COPY --from=ghcr.io/astral-sh/uv:0.13.12 /uv /uvx /bin/

WORKDIR /app
ENV PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PATH="/app/.venv/bin:$PATH"

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY app.py refund_bot.py evaluation.py index.html app.js ./
COPY data/orders.csv ./data/orders.csv
COPY vendor/ ./vendor/
EXPOSE 8080
CMD ["python", "app.py"]
