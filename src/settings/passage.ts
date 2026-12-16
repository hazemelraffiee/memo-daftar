import { MISTAKE_TYPE_IDS } from '@/domain/mistakeTypes';
import { getSetting } from './store';

export function visibleTypes() {
  try {
    const hidden: unknown = JSON.parse(getSetting('hidden_types') ?? '[]');
    if (Array.isArray(hidden)) {
      const visible = MISTAKE_TYPE_IDS.filter((id) => !hidden.includes(id));
      if (visible.length) return visible;
    }
  } catch {
    // Invalid local JSON must never leave the listener without marking controls.
  }
  return MISTAKE_TYPE_IDS;
}

export function passageScale() {
  return Math.max(0.75, Math.min(2, Number(getSetting('quran_font_scale')) || 1));
}

export function weakSpotsEnabled(roundId?: string) {
  const override = roundId ? getSetting(`round_weak_${roundId}`) : null;
  return !['0', 'false'].includes(override ?? getSetting('show_weak_spots_default') ?? 'true');
}
