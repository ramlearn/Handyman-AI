# Base python image for ADK Backend
FROM python:3.11-slim as backend

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Install python dependencies via uv
COPY pyproject.toml .
RUN pip install uv && uv pip install --system -r pyproject.toml chromadb google-genai pydantic fastapi uvicorn mcp python-dotenv

# Copy backend application (includes database)
COPY app/ ./app/

EXPOSE 8000

# Use uvicorn to serve the unified fast_api_app, binding to the dynamic PORT variable
CMD ["sh", "-c", "uvicorn app.fast_api_app:app --host 0.0.0.0 --port ${PORT:-8080}"]