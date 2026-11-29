import { validateCsvFile } from './csv.js';

export function createWorkerController(createWorker, notify) {
  let current = null;
  let pending = null;
  let queued = null;
  let nextId = 0;

  function stop() {
    const worker = current;
    current = pending = queued = null;
    worker?.terminate();
  }

  function reset(phase = 'idle') {
    stop();
    notify({ phase });
  }

  function fail(message) {
    stop();
    notify({ phase: 'error', message });
  }

  function send(request) {
    pending = request;
    try {
      current.postMessage(request);
    } catch {
      fail('The browser could not pass the file or settings to the worker. Try again.');
    }
  }

  function importFile(file) {
    stop();
    try {
      validateCsvFile(file);
    } catch (error) {
      fail(error.message);
      return;
    }
    try {
      const worker = createWorker();
      current = worker;
      worker.onmessage = ({ data }) => {
        if (worker !== current || data.id !== pending?.id) return;
        const { operation } = pending;
        pending = null;
        if (queued) {
          const latest = queued;
          queued = null;
          send(latest);
        } else if (data.error && operation === 'analyze') {
          notify({ phase: 'error', operation, message: data.error });
        } else if (data.error) {
          fail(data.error);
        } else {
          notify({ phase: 'ready', operation, ...data.result });
        }
      };
      worker.onerror = (event) => {
        event.preventDefault?.();
        if (worker === current) fail('The browser could not run the CSV worker. Try again or reload the page.');
      };
      worker.onmessageerror = () => {
        if (worker === current) fail('The browser could not read the worker result. Try again.');
      };
      notify({ phase: 'working', operation: 'import' });
      send({ id: ++nextId, operation: 'import', file });
    } catch {
      fail('This browser could not start a local CSV worker.');
    }
  }

  return {
    importFile, reset, reject: fail, dispose: stop,
    analyze() {
      if (!current || pending) return;
      notify({ phase: 'working', operation: 'analyze' });
      send({ id: ++nextId, operation: 'analyze' });
    },
    reprofile(settings) {
      if (!current) return;
      const request = { id: ++nextId, operation: 'profile', settings };
      notify({ phase: 'working', operation: 'profile' });
      if (pending) queued = request;
      else send(request);
    },
  };
}
