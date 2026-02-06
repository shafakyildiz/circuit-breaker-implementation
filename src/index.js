import express from 'express';
import { CircuitBreaker } from './lib/circuit-breaker.js';
import { fetchFromExternalApiSimulated } from './services/external-api.js';

const app = express();
const PORT = process.env.PORT ?? 3000;

// Circuit breaker: open after 5 failures, retry after 10s
const circuitBreaker = new CircuitBreaker({
  failureThreshold: 5,
  resetTimeout: 10_000,
  successThresholdInHalfOpen: 1,
});

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Circuit breaker status (for monitoring)
app.get('/circuit/status', (req, res) => {
  res.json(circuitBreaker.getStatus());
});

// Protected route: calls external service through the circuit breaker
app.get('/api/data', async (req, res) => {
  try {
    const data = await circuitBreaker.execute(() =>
      fetchFromExternalApiSimulated('/data')
    );
    res.json({ success: true, ...data });
  } catch (err) {
    const status = circuitBreaker.state === 'OPEN' ? 503 : 502;
    res.status(status).json({
      success: false,
      error: err.message,
      circuitState: circuitBreaker.state,
    });
  }
});

// Optional: trigger multiple calls to demonstrate opening the circuit
app.get('/api/demo', async (req, res) => {
  const count = Math.min(parseInt(req.query.n ?? '10', 10) || 10, 20);
  const results = [];

  for (let i = 0; i < count; i++) {
    try {
      const data = await circuitBreaker.execute(() =>
        fetchFromExternalApiSimulated(`/data?req=${i}`)
      );
      results.push({ i, ok: true, data });
    } catch (err) {
      results.push({ i, ok: false, error: err.message, state: circuitBreaker.state });
    }
  }

  res.json({
    circuitState: circuitBreaker.state,
    requests: results,
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log('  GET /health         – health check');
  console.log('  GET /circuit/status – circuit breaker state');
  console.log('  GET /api/data       – fetch data (protected by circuit)');
  console.log('  GET /api/demo?n=10  – run N requests to see circuit open/close');
});
