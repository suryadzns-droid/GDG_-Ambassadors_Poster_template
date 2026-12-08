export type TemplateMode = 'one' | 'two' | 'three';

export interface ImageFraming {
  zoom: number; // 1 to 2.5
  offsetX: number; // -100 to 100
  offsetY: number; // -100 to 100
}

export interface AmbassadorEntry {
  id: string;
  name: string;
  role: string;
  photoUrl: string | null;
  photoName: string;
  framing: ImageFraming;
}

export interface ThemePreset {
  id: string;
  label: string;
  color: string;
  frameDark: string;
  glowColor: string;
}

export interface TabPosterData {
  themeColor: string;
  collegeName: string;
  collegeLogoUrl: string | null;
  collegeLogoName: string;
  logoFit: 'cover' | 'contain';
  showCollegeInOneMode: boolean;
  ambassadors: AmbassadorEntry[];
}

export interface PosterState {
  mode: TemplateMode;
  tabs: Record<TemplateMode, TabPosterData>;
  dateText: string;
  timeText: string;
  venueText: string;
  quoteLine1: string;
  quoteLine2: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'green',
    label: 'GDG Green',
    color: '#1ebe49',
    frameDark: '#125434',
    glowColor: '#34a853',
  },
  {
    id: 'blue',
    label: 'GDG Blue',
    color: '#1a73e8',
    frameDark: '#103c7d',
    glowColor: '#4285f4',
  },
  {
    id: 'amber',
    label: 'DevFest Amber',
    color: '#f8aa00',
    frameDark: '#8c5a00',
    glowColor: '#f8aa00',
  },
  {
    id: 'red',
    label: 'GDG Red',
    color: '#e94335',
    frameDark: '#7d1c14',
    glowColor: '#ea4335',
  },
];

export const DEFAULT_FRAMING: ImageFraming = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
};

function createEmptyAmbassador(id: string): AmbassadorEntry {
  return {
    id,
    name: '',
    role: '',
    photoUrl: null,
    photoName: '',
    framing: { ...DEFAULT_FRAMING },
  };
}

export function createEmptyTabData(mode: TemplateMode): TabPosterData {
  const count = mode === 'one' ? 1 : mode === 'two' ? 2 : 3;
  return {
    themeColor: mode === 'one' ? '#f8aa00' : '#1ebe49',
    collegeName: '',
    collegeLogoUrl: null,
    collegeLogoName: '',
    logoFit: 'contain',
    showCollegeInOneMode: false,
    ambassadors: Array.from({ length: count }, (_, i) =>
      createEmptyAmbassador(`${mode}-amb-${i + 1}`),
    ),
  };
}

export function createInitialPosterState(): PosterState {
  return {
    mode: 'two',
    tabs: {
      one: createEmptyTabData('one'),
      two: createEmptyTabData('two'),
      three: createEmptyTabData('three'),
    },
    dateText: '19 Dec 2026',
    timeText: '09:00 AM - 5:00PM',
    venueText: 'TBA',
    quoteLine1: '“ Proud to have you as part of the',
    quoteLine2: 'DevFest Madurai 2026 journey! “',
  };
}
