/** Fixed pool of workers (lazily spawned on first submit). Bumping the generation drops stale results. */
export class WorkerPool {
  constructor(
    url,
    n = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)),
    workerOptions = { type: 'module' }
  ) {
    this.url = url;
    this.poolSize = Math.max(1, n);
    this.workerOptions = workerOptions;
    this.gen = 0;
    this.queue = [];
    this.busy = new Set();
    this.resolve = null;
    this.workers = [];
  }

  _ensureWorkers(needed) {
    const target = Math.min(this.poolSize, Math.max(1, needed));
    while (this.workers.length < target) {
      const w = new Worker(this.url, this.workerOptions);
      w.onmessage = (e) => this._done(w, e.data);
      w.onerror = (e) => console.error('worker error', e);
      this.workers.push(w);
    }
  }

  submit(jobs, onResult) {
    this.cancel();
    const gen = ++this.gen;
    return new Promise((res) => {
      this.resolve = res;
      this.onResult = onResult;
      this.remaining = jobs.length;
      this.queue = jobs.map((j) => ({ ...j, gen }));
      if (!jobs.length) {
        this.resolve = null;
        res(true);
        return;
      }
      this._ensureWorkers(jobs.length);
      for (const w of this.workers) if (!this.busy.has(w)) this._next(w);
    });
  }

  _next(w) {
    const j = this.queue.shift();
    if (!j) return;
    this.busy.add(w);
    w.postMessage(j);
  }

  _done(w, d) {
    this.busy.delete(w);
    if (d.gen === this.gen && this.resolve) {
      this.onResult(d);
      if (--this.remaining === 0) {
        const r = this.resolve;
        this.resolve = null;
        r(true);
      }
    }
    this._next(w);
  }

  cancel() {
    this.gen++;
    this.queue = [];
    if (this.resolve) {
      const r = this.resolve;
      this.resolve = null;
      r(false);
    }
  }
}
