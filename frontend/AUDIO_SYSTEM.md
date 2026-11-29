# NVIP audio foundation

NVIP sound starts off. Sound & Atmosphere in Account and Settings manages browser-local preferences. The small sound button in shared navigation controls master sound.

| Preference | Default |
| --- | --- |
| Master sound | Off |
| Ambient soundscape preference | On |
| Interface effects | On |
| Ambient volume | 20% |
| Effects volume | 30% |

Only these fields are saved under `nvip.audio.preferences.v1` using schema version 1. Invalid fields use defaults. Missing, malformed, and unsupported-version data use all defaults. Unavailable storage leaves the current page session usable.

## Architecture and playback

`src/features/audio/` contains the provider, context and `useAudio` hook, preferences, playback engine, tones, navigation handler, soundscape registry, global button, and settings. The provider stays mounted across route changes. The engine creates one native Web Audio context lazily during a supported gesture. Master enable prepares the engine silently. A saved enabled preference waits for eligible navigation, a workspace menu action, a tone preview, or another relevant sound-settings action. Failed effect activation is handled without a blocking dialog. Preview or re-enabling sound can retry it. Regular workflow events only play through an already activated engine.

Master mute immediately stops and disconnects an active tone and pauses and unloads ambient audio. Hiding the page does the same. Returning to a visible page requires another supported gesture. The engine reuses the existing context and closes it on provider teardown. Tones use soft gain envelopes with a capped peak, at most one active voice, and a 160 ms cooldown. No sound runs on mount, hover, input, chart interactions, or ordinary route changes.

## Events

| Event | Meaning |
| --- | --- |
| `navigation` | An explicit destination selection |
| `selection` | An explicitly designated workflow selection |
| `success` | Completion of an operation such as an export |
| `analysisComplete` | Processing finished independently of its scientific result |
| `warning` | An important input validation or technical issue |

All five sounds are original sine tones synthesized locally. The navigation tone is wired to Hub destination cards, workspace sidebar destinations and subpages, public and exploration navbar links, authentication header links, footer links, and the workspace bar’s Hub link. The workspace sidebar uses the selection tone for opening and explicitly closing its mobile menu, including Escape. Closing the menu as part of following a link uses only the navigation tone. Settings offers explicit previews of all five.

Shared links attach `onNavigationClick` from `useAudio()` directly to their `Link` or `NavLink`. It accepts same-origin links to a different pathname, including keyboard activation, and ignores the same pathname with only a fragment, query, or trailing slash change. It filters disabled links, downloads, other browsing targets, prevented events, and modified or non-primary clicks. A native click is handled once even if received by multiple registered handlers. The engine’s existing cooldown still applies to separate rapid actions. Automatic redirects use the router directly and stay silent.

```jsx
import { useAudio } from './features/audio/context.js';
import { audioEvents } from './features/audio/tones.js';

// Inside a component with an existing completion handler
const { play } = useAudio();

function handleCompleted(result) {
  setResult(result);
  play(audioEvents.analysisComplete);
}
```

Keep visual and accessible status feedback. Use the same completion tone for any scientific outcome. A catalog priority, a prediction category, a change direction, or lack of evidence should never be encoded as success or failure.

## Ambient foundation and Task 11

The registry includes landing, Hub, Exoplanet Explorer, Earth Observation, Research Center, Analytics & Insights, and Behind the Science. Every entry is empty. When approved same-origin soundscapes are available, set each applicable entry to `{ src, type }`, with a real asset URL and optional MIME type. The engine selects one looping HTMLAudioElement per scope and switches by unloading the old element before starting a new one. It checks declared format support and handles playback rejection. It creates no ambient element and makes no media request in the current release.

Task 11 can add approved assets, tune and listen-test effects, refine transitions, and selectively integrate scientific workflow events. Scientific sonification is a separate optional future feature. Any sonification must describe how measurements map to sound and identify the result as a representation of data.
