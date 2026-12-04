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
  function switchTheme() {
    const next = dark ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('nvip.theme',next); } catch { /* Use this session. */ }
  }
  const Icon = dark ? Moon : Sun;
  return <button type="button" className="theme-toggle" aria-label="Dark theme" aria-pressed={dark} onClick={switchTheme}><Icon size={18} aria-hidden="true" /></button>;
}
