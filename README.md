# Circuit Breaker Example with Express.js

A minimal example of the **circuit breaker** pattern in Node.js using Express. The circuit breaker protects your app from cascading failures when a downstream service is flaky or down.

## How it works

- **CLOSED** – Requests go through to the external service. Failures are counted.
- **OPEN** – After `failureThreshold` failures (default 5), the circuit opens. Requests fail immediately without calling the service.
- **HALF_OPEN** – After `resetTimeout` (default 10s), one request is allowed through. Success → back to CLOSED; failure → back to OPEN.

## Setup

```bash
npm install
```

## Run

```bash
npm start
```

Server runs at **http://localhost:3000**.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/circuit/status` | Current circuit state (CLOSED / OPEN / HALF_OPEN), failure count, options |
| GET | `/api/data` | Fetches data from a *simulated* external API, protected by the circuit breaker |
| GET | `/api/demo?n=10` | Runs `n` requests (max 20) to show the circuit opening and failing fast |

## Try it

1. **Single request (may succeed or fail):**
   ```bash
   curl http://localhost:3000/api/data
   ```

2. **See circuit state:**
   ```bash
   curl http://localhost:3000/circuit/status
   ```

3. **Trigger multiple requests** (with 30% simulated failure rate, circuit will open after 5 failures):
   ```bash
   curl "http://localhost:3000/api/demo?n=15"
   ```
   Once the circuit is OPEN, further calls to `/api/data` return 503 immediately. After ~10 seconds it goes HALF_OPEN and one test request is sent.

## Configuration

- **Failure rate** (simulated external API): set `EXTERNAL_FAIL_RATE=0.3` (0–1). Default `0.3`.
- **Circuit options** are in `src/index.js`: `failureThreshold`, `resetTimeout`, `successThresholdInHalfOpen`.

## Project layout

```
src/
  index.js              # Express app and routes
  lib/
    circuit-breaker.js  # CircuitBreaker class
  services/
    external-api.js     # Mock external API (simulated failures)
```

## Using a real external URL

Set `EXTERNAL_API_URL` and switch the route to use `fetchFromExternalApi()` instead of `fetchFromExternalApiSimulated()` in `src/index.js` (and implement the real fetch in `external-api.js`).
