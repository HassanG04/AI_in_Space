import { decodeCsv, parseCsv, validateCsvFile } from './csv.js';
import { prepareDataset, profileDataset } from './profiling.js';

// Each worker holds a single authoritative dataset for the lifetime of this session.
export function createWorkerSession() {
  let dataset;
  let fileInfo;
  return async function run({ operation, file, settings }) {
    if (operation === 'import') {
      dataset = undefined;
      validateCsvFile(file);
      const text = decodeCsv(await file.arrayBuffer());
      dataset = prepareDataset(parseCsv(text));
      fileInfo = { name: file.name, size: file.size };
    } else if (operation !== 'profile' || !dataset) {
      throw new Error('Choose a CSV file before profiling.');
    }
    return { file: fileInfo, profile: profileDataset(dataset, settings) };
  };
}
