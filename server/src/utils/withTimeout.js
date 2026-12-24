// A time limit on a call that has none of its own, or one too long.

/**
 * A promise that rejects with a `TimeoutError` when `promise` takes longer than `timeoutMs`. The call itself is not
 * stopped: the caller must be safe when it completes late.
 * @param {Promise<T>} promise - the call to wait for
 * @param {number} timeoutMs - how long to wait
 * @returns {Promise<T>} its result, or a rejection after the timeout
 * @template T
 */
export function withTimeout(promise, timeoutMs) {
  let timer;
  const timeout = new Promise((_, reject) => {
    const timeoutError = Object.assign(new Error(`quá ${timeoutMs}ms`), { name: 'TimeoutError' });
    timer = setTimeout(() => reject(timeoutError), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
