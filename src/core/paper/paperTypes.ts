export interface PaperSpec {
  id: string;
  name: string;
  width: number;     // meters (e.g. 0.2159 for US Letter)
  height: number;    // meters (e.g. 0.2794 for US Letter)
  gsm: number;       // grams per square meter (e.g. 80)
  thickness: number; // meters (e.g. 0.0001)
  color: string;     // Primary paper surface color
  accentColor?: string;
  description: string;
}

export const PAPER_PRESETS: Record<string, PaperSpec> = {
  usLetter: {
    id: 'usLetter',
    name: 'US Letter (Standard Copy)',
    width: 0.2159,
    height: 0.2794,
    gsm: 80,
    thickness: 0.0001,
    color: '#f8fafc',
    accentColor: '#3b82f6',
    description: 'Standard 20lb / 80 GSM office paper. Balanced stiffness and weight.',
  },
  a4: {
    id: 'a4',
    name: 'A4 International',
    width: 0.2100,
    height: 0.2970,
    gsm: 80,
    thickness: 0.0001,
    color: '#f8fafc',
    accentColor: '#10b981',
    description: 'ISO 216 international standard (1:√2 aspect ratio). Superior glide span.',
  },
  lightweight: {
    id: 'lightweight',
    name: 'Airmail Lightweight',
    width: 0.2159,
    height: 0.2794,
    gsm: 60,
    thickness: 0.000075,
    color: '#fef3c7',
    accentColor: '#f59e0b',
    description: '60 GSM thin stock. Floats gently, highly responsive to thermals.',
  },
  cardstock: {
    id: 'cardstock',
    name: 'Heavy Cardstock',
    width: 0.2159,
    height: 0.2794,
    gsm: 160,
    thickness: 0.00022,
    color: '#e2e8f0',
    accentColor: '#8b5cf6',
    description: '160 GSM rigid craft board. Heavy momentum, fast darts, cuts through drag.',
  },
  origamiSquare: {
    id: 'origamiSquare',
    name: 'Origami Square',
    width: 0.2000,
    height: 0.2000,
    gsm: 75,
    thickness: 0.00009,
    color: '#fce7f3',
    accentColor: '#ec4899',
    description: '200x200mm square sheet. Ideal for Japanese origami locks.',
  },
};

export const DEFAULT_PAPER = PAPER_PRESETS.usLetter;
