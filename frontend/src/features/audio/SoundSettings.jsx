import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { Button, Card } from '../../components/common/primitives.jsx';
import { useAudio } from './context.js';
import { soundscapes } from './soundscape.js';
import { audioEvents } from './tones.js';

const channelControls = [
  { key: 'ambient', title: 'Ambient soundscape', volume: 'Ambient volume' },
  { key: 'effects', title: 'Interface effects', volume: 'Effects volume' },
];
const availableTones = [
  [audioEvents.navigation, 'Navigation'], [audioEvents.selection, 'Selection'],
  [audioEvents.success, 'Action completed'], [audioEvents.analysisComplete, 'Analysis completed'],
  [audioEvents.warning, 'Input warning'],
];
const anySoundscape = Object.values(soundscapes).some(Boolean);

export default function SoundSettings() {
  const { preferences, status, update, restoreDefaults, preview } = useAudio();
  const [tone, setTone] = useState(audioEvents.navigation);
  const effectsStatus = {
    waiting: 'Saved sound is waiting for navigation, a workspace menu action, or a tone preview.',
    ready: 'Interface effects are ready.',
    blocked: 'The browser could not start interface effects. Select Preview tone to retry.',
    unsupported: 'This browser does not support synthesized interface effects.',
  };

  return (
    <Card as="section" className="sound-settings" aria-labelledby="sound-settings-heading">
      <div className="sound-settings-intro">
        <Volume2 size={21} aria-hidden="true" />
        <div>
          <h2 id="sound-settings-heading">Sound &amp; Atmosphere</h2>
          <p>Sound preferences belong to this browser. Master sound controls both channels.</p>
        </div>
      </div>
      <label className="sound-setting"><input type="checkbox" checked={preferences.enabled}
        onChange={(event) => update({ enabled: event.target.checked })} />Master sound</label>
      <div className="sound-settings-grid">
        {channelControls.map(({ key, title, volume }) => {
          const volumeKey = key + 'Volume';
          const unavailable = key === 'ambient' && !anySoundscape;
          return <fieldset key={key}>
            <legend>{title}</legend>
            <label className="sound-setting"><input type="checkbox" checked={preferences[key]}
              onChange={(event) => update({ [key]: event.target.checked })} />{title} preference</label>
            <label className="sound-volume">
              <span>{volume}<span aria-hidden="true">{preferences[volumeKey]}%</span></span>
              <input type="range" min="0" max="100" step="1" value={preferences[volumeKey]}
                aria-valuetext={preferences[volumeKey] + '%'}
                onChange={(event) => update({ [volumeKey]: event.target.valueAsNumber })} />
            </label>
            {unavailable && <p>Ambient audio is unavailable. These settings will apply when soundscapes are installed.</p>}
          </fieldset>;
        })}
      </div>
      <p className="sound-status" role="status">{!preferences.enabled ? 'Master sound is off.' :
        !preferences.effects ? 'Interface effects are off.' :
        !preferences.effectsVolume ? 'Effects volume is 0%.' : effectsStatus[status]}</p>
      <div className="sound-preview actions">
        <label className="sound-preview-choice">Preview sound
          <select value={tone} onChange={(event) => setTone(event.target.value)}>
            {availableTones.map(([event, label]) => <option key={event} value={event}>{label}</option>)}
          </select>
        </label>
        <Button variant="secondary" disabled={!preferences.enabled || !preferences.effects || !preferences.effectsVolume ||
          status === 'unsupported'} onClick={() => { void preview(tone); }}>Preview tone</Button>
        <Button variant="secondary" onClick={restoreDefaults}>Restore defaults</Button>
      </div>
    </Card>
  );
}
