// Add only approved, same-origin assets. Each configured entry has src and an optional type.
export const soundscapes = Object.freeze({
  landing: null,
  hub: null,
  exoplanets: null,
  earth: null,
  research: null,
  analytics: null,
  methodology: null,
});

export function soundscapeScope(pathname) {
  if (pathname === '/') return 'landing';
  const section = pathname.split('/')[1];
  return Object.hasOwn(soundscapes, section) ? section : null;
}

export function createSoundscapePlayer(createElement) {
  let current = null;
  let blockedSource = null;

  function stop() {
    if (!current) return;
    const { element, onError } = current;
    current = null;
    element.removeEventListener('error', onError);
    element.pause();
    element.removeAttribute('src');
    element.load();
  }

  function sync(asset, volume, retry = false) {
    if (!asset || !volume) {
      stop();
      return;
    }
    if (current?.src === asset.src) {
      current.element.volume = volume;
      return;
    }
    stop();
    if (!retry && blockedSource === asset.src) return;

    let element;
    const onError = () => {
      if (current?.element !== element) return;
      blockedSource = asset.src;
      stop();
    };
    try {
      element = createElement();
      if (asset.type && !element.canPlayType(asset.type)) {
        blockedSource = asset.src;
        return;
      }
      current = { element, src: asset.src, onError };
      element.addEventListener('error', onError);
      element.loop = true;
      element.preload = 'none';
      element.volume = volume;
      element.src = asset.src;
      Promise.resolve(element.play()).catch(onError);
    } catch {
      blockedSource = asset.src;
      onError();
    }
  }

  return { sync, stop };
}
