import { decodeCsv, parseCsv, validateCsvFile } from './csv.js';
import { prepareDataset, profileDataset } from './profiling.js';
import { analyzeDataset } from './analysis.js';

// Each worker holds a single authoritative dataset for the lifetime of this session.
export function createWorkerSession() {
  let dataset;
  let fileInfo;
  let profile;
  let activeSettings;
  return async function run({ operation, file, settings }) {
    if (operation === 'import') {
      dataset = undefined;
      validateCsvFile(file);
      const text = decodeCsv(await file.arrayBuffer());
      dataset = prepareDataset(parseCsv(text));
      fileInfo = { name: file.name, size: file.size };
    } else if (!dataset) {
      throw new Error('Choose a CSV file before profiling.');
    } else if (operation === 'analyze') {
      return { analysis: analyzeDataset(dataset, profile, activeSettings) };
    } else if (operation !== 'profile') {
      throw new Error('Unsupported dataset operation.');
    }
    const nextProfile = profileDataset(dataset, settings);
    activeSettings = settings;
    profile = nextProfile;
    return { file: fileInfo, profile };
  };
}
