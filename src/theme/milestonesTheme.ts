/**
 * ============================================================================
 * TEAM 23 · MEDIUM-WAVE AM RADIO — SEMANTIC LED ACCENT THEME SYSTEM
 * ============================================================================
 *
 * Maps the 5 application views directly onto the 5 physical LEDs of Team 23's
 * unified 9 V AM receiver PCB:
 *   - home -> D5 Electric Blue  (#38BDF8) — Zero-Reference Diode
 *   - m1   -> D6 Crimson Red    (#EF4444) — Signal Bar Level 1
 *   - m2   -> D7 Signal Orange  (#F97316) — Signal Bar Level 2
 *   - m3   -> D8 Amber Yellow   (#EAB308) — Signal Bar Level 3
 *   - m4   -> D9 Emerald Green  (#22C55E) — Signal Bar Level 4 (Peak Lock)
 * ============================================================================
 */

export type PageId = 'home' | 'm1' | 'm2' | 'm3' | 'm4';

export interface MilestoneThemeConfig {
  /** Stable route identifier */
  id: PageId;
  /** Short hardware channel code */
  code: 'OVW' | 'M1' | 'M2' | 'M3' | 'M4';
  /** Two-digit instrument channel index for recessed navbar rail */
  railIndex: '00' | '01' | '02' | '03' | '04';
  /** Two-line technical label for recessed navbar rail */
  railLabel: string;
  /** Brightened high-legibility active text tint for recessed rail */
  activeTint: string;
  /** Concise navigation bar label */
  navLabel: string;
  /** Full technical view title */
  fullTitle: string;
  /** Concise subsystem descriptor for mobile drawer & footer pagination */
  shortStage: string;
  /** Corresponding physical PCB LED designator */
  ledDesignator: 'D5' | 'D6' | 'D7' | 'D8' | 'D9';
  /** Human-readable LED identification */
  ledName: string;
  /** Primary 10% LED accent hex (`--accent-led`) */
  ledColor: string;
  /** Atmospheric glow tint (`--accent-glow`) */
  ledGlow: string;
  /** Subtle surface tint (`--accent-soft`) */
  ledSoft: string;
  /** Highlighted hairline border tint (`--accent-border`) */
  ledBorder: string;
  /** Comma-separated RGB triplet for Canvas / WebGL / rgba helpers */
  ledRgb: string;
  /** Concise operating telemetry tag */
  freqHint: string;
  /** Triggers the celebratory emerald sweep transition on Milestone 4 */
  isFinalCelebration?: boolean;
}

export interface NavItemConfig {
  id: PageId;
  railIndex: MilestoneThemeConfig['railIndex'];
  railLabel: string;
  activeTint: string;
  label: string;
  shortLabel: string;
  code: MilestoneThemeConfig['code'];
  ledDesignator: MilestoneThemeConfig['ledDesignator'];
  ledColor: string;
  stageHint: string;
}

export const PAGE_ORDER: readonly PageId[] = [
  'home',
  'm1',
  'm2',
  'm3',
  'm4',
] as const;

export const MILESTONE_THEMES: Record<PageId, MilestoneThemeConfig> = {
  home: {
    id: 'home',
    code: 'OVW',
    railIndex: '00',
    railLabel: 'Overview',
    activeTint: '#60A5FA',
    navLabel: 'Overview',
    fullTitle: 'Medium-Wave AM Receiver Overview',
    shortStage: 'Unified 9 V Receiver · Team 23',
    ledDesignator: 'D5',
    ledName: 'Electric Blue — D5 Reference',
    ledColor: '#38BDF8',
    ledGlow: 'rgba(56, 189, 248, 0.22)',
    ledSoft: 'rgba(56, 189, 248, 0.08)',
    ledBorder: 'rgba(56, 189, 248, 0.34)',
    ledRgb: '56, 189, 248',
    freqHint: '531–1602 kHz',
  },
  m1: {
    id: 'm1',
    code: 'M1',
    railIndex: '01',
    railLabel: 'M1·Tuner',
    activeTint: '#F87171',
    navLabel: 'M1',
    fullTitle: 'Tuner LC Tank & Envelope Detector',
    shortStage: '75T Coil · VC1 · 1N60P',
    ledDesignator: 'D6',
    ledName: 'Crimson Red — D6',
    ledColor: '#EF4444',
    ledGlow: 'rgba(239, 68, 68, 0.22)',
    ledSoft: 'rgba(239, 68, 68, 0.08)',
    ledBorder: 'rgba(239, 68, 68, 0.34)',
    ledRgb: '239, 68, 68',
    freqHint: '819 kHz f₀',
  },
  m2: {
    id: 'm2',
    code: 'M2',
    railIndex: '02',
    railLabel: 'M2·RF',
    activeTint: '#FB923C',
    navLabel: 'M2',
    fullTitle: "Board 1′ Two-Stage RF Amplifier",
    shortStage: '2× 2N3904 · Biased Detector',
    ledDesignator: 'D7',
    ledName: 'Signal Orange — D7',
    ledColor: '#F97316',
    ledGlow: 'rgba(249, 115, 22, 0.22)',
    ledSoft: 'rgba(249, 115, 22, 0.08)',
    ledBorder: 'rgba(249, 115, 22, 0.34)',
    ledRgb: '249, 115, 22',
    freqHint: '1.000 MHz RF',
  },
  m3: {
    id: 'm3',
    code: 'M3',
    railIndex: '03',
    railLabel: 'M3·Audio',
    activeTint: '#FACC15',
    navLabel: 'M3',
    fullTitle: 'Soldered Dot-Board & LM386 Audio Stage',
    shortStage: 'Dot-Board · LM386N-1 · 8 Ω',
    ledDesignator: 'D8',
    ledName: 'Amber Yellow — D8',
    ledColor: '#EAB308',
    ledGlow: 'rgba(234, 179, 8, 0.22)',
    ledSoft: 'rgba(234, 179, 8, 0.08)',
    ledBorder: 'rgba(234, 179, 8, 0.34)',
    ledRgb: '234, 179, 8',
    freqHint: '1 kHz Audio',
  },
  m4: {
    id: 'm4',
    code: 'M4',
    railIndex: '04',
    railLabel: 'M4·PCB',
    activeTint: '#4ADE80',
    navLabel: 'M4',
    fullTitle: '4-LED Signal Meter & Unified 9 V PCB',
    shortStage: 'LM358 · LM339 · Final PCB',
    ledDesignator: 'D9',
    ledName: 'Emerald Green — D9',
    ledColor: '#22C55E',
    ledGlow: 'rgba(34, 197, 94, 0.22)',
    ledSoft: 'rgba(34, 197, 94, 0.08)',
    ledBorder: 'rgba(34, 197, 94, 0.34)',
    ledRgb: '34, 197, 94',
    freqHint: '9 V Unified',
    isFinalCelebration: true,
  },
};

export const NAV_ITEMS: readonly NavItemConfig[] = PAGE_ORDER.map((id) => {
  const theme = MILESTONE_THEMES[id];
  return {
    id: theme.id,
    railIndex: theme.railIndex,
    railLabel: theme.railLabel,
    activeTint: theme.activeTint,
    label: theme.navLabel,
    shortLabel: theme.id === 'home' ? 'Overview' : theme.code,
    code: theme.code,
    ledDesignator: theme.ledDesignator,
    ledColor: theme.ledColor,
    stageHint: theme.shortStage,
  };
});

export function getAdjacentPages(page: PageId): {
  prev: PageId | null;
  next: PageId | null;
} {
  const idx = PAGE_ORDER.indexOf(page);
  return {
    prev: idx > 0 ? PAGE_ORDER[idx - 1] : null,
    next: idx >= 0 && idx < PAGE_ORDER.length - 1 ? PAGE_ORDER[idx + 1] : null,
  };
}
