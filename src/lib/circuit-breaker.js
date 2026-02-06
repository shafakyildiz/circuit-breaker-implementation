/**
 * Circuit Breaker - prevents cascading failures when a dependency is down.
 * States: CLOSED (normal) → OPEN (failing fast) → HALF_OPEN (probing) → CLOSED
 */
const STATES = Object.freeze({
  CLOSED: 'CLOSED',
  OPEN: 'OPEN',
  HALF_OPEN: 'HALF_OPEN',
});

export class CircuitBreaker {
  #state = STATES.CLOSED;
  #failures = 0;
  #successes = 0;
  #lastFailureTime = null;
  #options;

  /**
   * @param {Object} options
   * @param {number} [options.failureThreshold=5] - failures before opening
   * @param {number} [options.resetTimeout=10000] - ms before trying half-open (ms)
   * @param {number} [options.successThresholdInHalfOpen=1] - successes in half-open to close
   */
  constructor(options = {}) {
    this.#options = {
      failureThreshold: options.failureThreshold ?? 5,
      resetTimeout: options.resetTimeout ?? 10_000,
      successThresholdInHalfOpen: options.successThresholdInHalfOpen ?? 1,
    };
  }

  get state() {
    return this.#state;
  }

  get failures() {
    return this.#failures;
  }

  /** Execute an async function through the circuit breaker. */
  async execute(fn) {
    if (this.#state === STATES.OPEN) {
      if (this.#shouldAttemptReset()) {
        this.#state = STATES.HALF_OPEN;
        this.#successes = 0;
      } else {
        throw new Error('Circuit breaker is OPEN – failing fast');
      }
    }

    try {
      const result = await fn();
      this.#onSuccess();
      return result;
    } catch (err) {
      this.#onFailure();
      throw err;
    }
  }

  #onSuccess() {
    this.#failures = 0;
    if (this.#state === STATES.HALF_OPEN) {
      this.#successes++;
      if (this.#successes >= this.#options.successThresholdInHalfOpen) {
        this.#state = STATES.CLOSED;
        this.#successes = 0;
      }
    }
  }

  #onFailure() {
    this.#failures++;
    this.#lastFailureTime = Date.now();
    if (this.#state === STATES.HALF_OPEN) {
      this.#state = STATES.OPEN;
    } else if (this.#failures >= this.#options.failureThreshold) {
      this.#state = STATES.OPEN;
    }
  }

  #shouldAttemptReset() {
    if (!this.#lastFailureTime) return true;
    return Date.now() - this.#lastFailureTime >= this.#options.resetTimeout;
  }

  /** Get status for monitoring/debugging. */
  getStatus() {
    return {
      state: this.#state,
      failures: this.#failures,
      successes: this.#successes,
      lastFailureTime: this.#lastFailureTime,
      options: this.#options,
    };
  }
}
