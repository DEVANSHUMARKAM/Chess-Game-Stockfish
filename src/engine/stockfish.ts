export function createEngine() {
  return new Worker(
    new URL('./stockfish.worker.ts', import.meta.url),
    { type: 'module' }
  );
}
