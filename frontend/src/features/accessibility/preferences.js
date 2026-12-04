export const preferenceKey = 'nvip.accessibility.v1';
export const ambientMotionKey = 'nvip.ambient-motion.v1';
export const textScales = [100, 125, 150, 200];
export const chartPalettes = [
  ['default', 'NVIP default'],
  ['colorblind', 'Colorblind-friendly'],
  ['monochrome', 'Monochrome'],
];
export const defaultPreferences = Object.freeze({
  high_contrast: false,
  text_scale: 100,
  motion: 'system',
  chart_palette: 'default',
});

export function validatePreferences(value) {
  return {
    high_contrast: value?.high_contrast === true,
    text_scale: textScales.includes(value?.text_scale) ? value.text_scale : defaultPreferences.text_scale,
    motion: ['system', 'reduced', 'full'].includes(value?.motion) ? value.motion :
      value?.reduced_motion === true ? 'reduced' : 'system',
    chart_palette: chartPalettes.some(([key]) => key === value?.chart_palette) ?
      value.chart_palette : defaultPreferences.chart_palette,
  };
}

export function readPreferences(storage) {
  try {
    return validatePreferences(JSON.parse(storage().getItem(preferenceKey)));
  } catch {
    return defaultPreferences;
  }
}

export function readAmbientMotion(storage) {
  try {
    return storage().getItem(ambientMotionKey) !== 'paused';
  } catch {
    return true;
  }
}
