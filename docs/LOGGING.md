# Logging & Monitoring Guide

Structured logging and observability patterns for Dama.

---

## Current State

**Development:** Print statements (stdout)  
**Production:** TODO — structured JSON logs

---

## Phase 1: Replace Print with Structured Logging

### Pattern: JSON Logging (Production)

```python
import logging
import json
from pythonjsonlogger import jsonlogger

# Setup in main.py
formatter = jsonlogger.JsonFormatter()
handler = logging.StreamHandler()
handler.setFormatter(formatter)
logger = logging.getLogger()
logger.addHandler(handler)
logger.setLevel(logging.INFO)
```

### Use in Code

```python
# BAD (current)
print(f"Conflict resolved: {conflict_id}")

# GOOD (structured)
logger.info("conflict_resolved", extra={
    "conflict_id": conflict_id,
    "decision": decision,
    "timestamp": datetime.utcnow().isoformat()
})
```

### Output
```json
{"message": "conflict_resolved", "conflict_id": 123, "decision": "include", "timestamp": "2026-06-03T10:30:00Z"}
```

---

## Phase 2: Error Tracking (Sentry)

### Setup
```python
import sentry_sdk

sentry_sdk.init(
    dsn=settings.sentry_dsn,
    environment=settings.app_env,
    traces_sample_rate=0.1
)
```

### Use
```python
try:
    await claude_api_call()
except Exception as e:
    sentry_sdk.capture_exception(e)
    logger.error("claude_error", extra={"error": str(e), "tokens": input_tokens})
```

---

## Phase 3: Performance Monitoring (OpenTelemetry)

```python
from opentelemetry import metrics
from opentelemetry.exporter.prometheus import PrometheusMetricReader

reader = PrometheusMetricReader()
provider = MeterProvider(metric_readers=[reader])

# Track API latency
api_latency = provider.get_meter("dama").create_histogram("api_latency_ms")
api_latency.record(response_time)
```

---

## Key Metrics to Track

| Metric | Purpose |
|--------|---------|
| `api_latency` | Response time per endpoint |
| `claude_tokens` | Total/per-project usage |
| `claude_cost` | Estimated cost |
| `conflict_count` | Disagreements per project |
| `db_query_time` | Slow queries |
| `error_rate` | Exceptions per endpoint |

---

## Dashboard Idea (Grafana)

```
Dama Metrics
├── API Health
│   ├── Requests/sec
│   ├── Error rate
│   └── p95 latency
├── Claude Usage
│   ├── Tokens/day
│   ├── Cost/project
│   └── Cache hit rate
└── Database
    ├── Connections
    ├── Slow queries
    └── Storage size
```

---

## Roadmap

- [ ] Replace 50% of prints with logger.info() (Phase 1)
- [ ] Setup Sentry for error tracking (Phase 1)
- [ ] Setup Prometheus metrics (Phase 2)
- [ ] Connect to Grafana dashboard (Phase 2)
- [ ] Log audit trail (who changed what) (Phase 2)
