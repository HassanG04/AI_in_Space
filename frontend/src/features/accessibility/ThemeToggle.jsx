import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';

const system = window.matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;
function saved() {
  try { return localStorage.getItem('nvip.theme'); } catch { return null; }
}
function followSystem() {
  const value = saved();
  root.dataset.theme = ['light','dark'].includes(value) ? value : system.matches ? 'dark' : 'light';
}
system.addEventListener('change', followSystem);
window.addEventListener('storage', followSystem);
function subscribe(callback) {
  const observer = new MutationObserver(callback);
  observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}
export default function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => root.dataset.theme === 'dark');
  function switchTheme(event) {
    const next = dark ? 'light' : 'dark';
    const bounds = event.currentTarget.getBoundingClientRect();
    root.style.setProperty('--theme-x', bounds.x + bounds.width/2 + 'px');
    root.style.setProperty('--theme-y', bounds.y + bounds.height/2 + 'px');
    const change = () => { root.dataset.theme = next; };
    if (document.startViewTransition) document.startViewTransition(change);
    else {
      change();
      document.body.animate([{opacity:.72},{opacity:1}],{duration:280});
    }
    try { localStorage.setItem('nvip.theme',next); } catch { /* Use this session. */ }
  }
  return (
    <button type="button" className="theme-toggle" aria-label="Dark theme" aria-pressed={dark} onClick={switchTheme}>
      <span className="theme-sky" aria-hidden="true">
        <span className="theme-night"><Moon size={16} /><i /><i /></span>
        <span className="theme-day"><Sun size={16} /><i /><i /></span>
      </span>
    </button>
  );
}
