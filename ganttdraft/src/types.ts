export interface Task {
  id: string;
  name: string;
  startDate: string; // ISO format
  endDate: string;   // ISO format
  parentId: string | null;
  phase?: string;
  color?: string;
  isExpanded?: boolean;
  progress?: number; // 0 to 100
}

export type ViewMode = 'detailed' | 'combined';

export const VIBRANT_COLORS = [
  '#0f172a', // Slate 900
  '#1e40af', // Blue 800
  '#3730a3', // Indigo 800
  '#5b21b6', // Violet 800
  '#86198f', // Fuchsia 800
  '#9d174d', // Pink 800
  '#9f1239', // Rose 800
  '#b91c1c', // Red 700
  '#c2410c', // Orange 700
  '#b45309', // Amber 700
  '#15803d', // Green 700
  '#047857', // Emerald 700
  '#0e7490', // Cyan 700
  '#0369a1', // Sky 700
];

export const COLOR_THEMES = [
  {
    name: 'Cyberpunk',
    colors: ['#0ea5e9', '#d946ef', '#f43f5e', '#fbbf24', '#22c55e']
  },
  {
    name: 'Sunset',
    colors: ['#f43f5e', '#fb923c', '#facc15', '#a855f7', '#6366f1']
  },
  {
    name: 'Forest',
    colors: ['#065f46', '#059669', '#10b981', '#34d399', '#6ee7b7']
  },
  {
    name: 'Ocean',
    colors: ['#1e3a8a', '#1e40af', '#3b82f6', '#60a5fa', '#93c5fd']
  }
];

export const INITIAL_TASKS: Task[] = [
  {
    id: 'p1',
    name: 'Phase 1: Research',
    startDate: '2024-10-01',
    endDate: '2024-10-12',
    parentId: null,
    isExpanded: true,
    color: '#1e3a8a', // Deep Blue
    progress: 100
  },
  {
    id: 't1-1',
    name: 'Market Analysis',
    startDate: '2024-10-01',
    endDate: '2024-10-05',
    parentId: 'p1',
    color: '#3b82f6', // Bright Blue
    progress: 100
  },
  {
    id: 't1-2',
    name: 'Competitor Audit',
    startDate: '2024-10-04',
    endDate: '2024-10-08',
    parentId: 'p1',
    color: '#60a5fa', // Sky Blue
    progress: 100
  },
  {
    id: 't1-3',
    name: 'User Personas',
    startDate: '2024-10-08',
    endDate: '2024-10-12',
    parentId: 'p1',
    color: '#93c5fd', // Light Blue
    progress: 100
  },
  {
    id: 'p2',
    name: 'Phase 2: Design',
    startDate: '2024-10-13',
    endDate: '2024-10-30',
    parentId: null,
    isExpanded: true,
    color: '#ea580c', // Orange
    progress: 45
  },
  {
    id: 't2-1',
    name: 'Wireframing',
    startDate: '2024-10-13',
    endDate: '2024-10-20',
    parentId: 'p2',
    color: '#f97316', // Bright Orange
    progress: 80
  },
  {
    id: 't2-2',
    name: 'Visual System',
    startDate: '2024-10-18',
    endDate: '2024-10-25',
    parentId: 'p2',
    color: '#fb923c', // Soft Orange
    progress: 40
  },
  {
    id: 't2-3',
    name: 'Prototyping',
    startDate: '2024-10-24',
    endDate: '2024-10-30',
    parentId: 'p2',
    color: '#fdba74', // Pale Orange
    progress: 0
  },
  {
    id: 'p3',
    name: 'Phase 3: Development',
    startDate: '2024-11-01',
    endDate: '2024-11-20',
    parentId: null,
    isExpanded: true,
    color: '#065f46', // Emerald
    progress: 0
  },
  {
    id: 't3-1',
    name: 'API Schema Design',
    startDate: '2024-11-01',
    endDate: '2024-11-05',
    parentId: 'p3',
    color: '#10b981', // Bright Emerald
    progress: 0
  },
  {
    id: 't3-2',
    name: 'Frontend Framework Setup',
    startDate: '2024-11-03',
    endDate: '2024-11-08',
    parentId: 'p3',
    color: '#34d399', // Soft Emerald
    progress: 0
  },
  {
    id: 't3-3',
    name: 'Cloud Infrastructure',
    startDate: '2024-11-06',
    endDate: '2024-11-15',
    parentId: 'p3',
    color: '#6ee7b7', // Pale Emerald
    progress: 0
  },
  {
    id: 't3-4',
    name: 'Core Module Build',
    startDate: '2024-11-10',
    endDate: '2024-11-20',
    parentId: 'p3',
    color: '#a7f3d0', // Light Mint
    progress: 0
  },
  {
    id: 'p4',
    name: 'Phase 4: Launch',
    startDate: '2024-11-21',
    endDate: '2024-11-30',
    parentId: null,
    isExpanded: true,
    color: '#9d174d', // Rose
    progress: 0
  },
  {
    id: 't4-1',
    name: 'QA & Final Polish',
    startDate: '2024-11-21',
    endDate: '2024-11-26',
    parentId: 'p4',
    color: '#e11d48', // Bright Rose
    progress: 0
  },
  {
    id: 't4-2',
    name: 'Product Reveal',
    startDate: '2024-11-27',
    endDate: '2024-11-30',
    parentId: 'p4',
    color: '#fb7185', // Soft Rose
    progress: 0
  }
];
