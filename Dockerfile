FROM node:24-alpine AS frontend
WORKDIR /app/web
COPY web/package*.json ./
RUN npm ci
COPY web ./
RUN VITE_USE_API=1 npm run build
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --system --uid 10001 appuser
COPY engine.py main.py storage.py intelligence.py cluster.py ./
RUN mkdir -p /app/data && chown 10001:10001 /app/data
COPY static ./static
COPY --from=frontend /app/web/dist ./web/dist
USER 10001
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host","0.0.0.0","--port","8000"]
