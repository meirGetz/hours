// Re-renders the main screen from the state.
import { renderHero, renderProject, renderKpis } from './todayView.js';
import { renderMonth } from './monthView.js';
export function render(){ renderHero(); renderProject(); renderMonth(); renderKpis(); }
