import { createRoot } from 'react-dom/client';
import { App } from './pages/App';
import { applyReset } from './game/core/reset';
import './ui/styles.css';

// Before anything reads saved data, so an out-of-date save never leaks into the new start.
applyReset();
createRoot(document.getElementById('root')!).render(<App />);
