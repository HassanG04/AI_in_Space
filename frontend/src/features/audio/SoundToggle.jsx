import { Volume2, VolumeX } from 'lucide-react';
import { useAudio } from './context.js';

export default function SoundToggle() {
  const { preferences, playbackState, activate, update } = useAudio();
  const active = playbackState === 'active';
  const Icon = active ? Volume2 : VolumeX;
  const title = active ? 'Mute NVIP sound' : playbackState === 'retry' ? 'Retry NVIP sound' : 'Start NVIP sound';

  function toggle() {
    if (preferences.enabled && !active) void activate();
    else update({ enabled: !active });
  }
  return (
    <button data-own-audio="" className="sound-toggle" type="button" aria-label="NVIP sound" aria-pressed={active} title={title}
      onClick={toggle}>
      <Icon size={19} aria-hidden="true" />
    </button>
  );
}
