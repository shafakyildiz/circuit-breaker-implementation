/**
 * Mock external API – simulates a flaky downstream service.
 * Set FAIL_RATE (0–1) to control how often it fails for demo.
 */
const FAIL_RATE = parseFloat(process.env.EXTERNAL_FAIL_RATE ?? '0.3');
const BASE_URL = process.env.EXTERNAL_API_URL ?? 'http://localhost:3001';

export async function fetchFromExternalApi(path = '/data') {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });

  if (!res.ok) {
    throw new Error(`External API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

/**
 * Simulated call that fails randomly (no real HTTP) – for demo without second server.
 */
export async function fetchFromExternalApiSimulated(path = '/data') {
  await new Promise((r) => setTimeout(r, 100 + Math.random() * 200));

  if (Math.random() < FAIL_RATE) {
    throw new Error('Simulated external service failure');
  }

  return {
    source: 'external',
    path,
    timestamp: new Date().toISOString(),
    data: { message: 'Hello from external service' },
  };
}
