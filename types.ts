
export interface CharacterDef {
  name: string;
  description: string;
}

export interface LocationDef {
  name: string;
  description: string;
}

export interface Panel {
  id: string;
  description: string;
  imagePrompt: string;
  caption?: string;
  layoutWeight: 'normal' | 'wide' | 'tall' | 'large';
  imageUrl?: string;
  locationName: string;
}

export interface Page {
  pageNumber: number;
  panels: Panel[];
}

export interface Comic {
  title: string;
  description: string;
  style: string;
  characters: CharacterDef[];
  locations: LocationDef[];
  pages: Page[];
  worldRefPrompt?: string;
  worldRefUrl?: string;
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  PLANNING = 'PLANNING',
  CHAR_GEN = 'CHAR_GEN',
  GENERATING_IMAGES = 'GENERATING_IMAGES',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface GenerationProgress {
  status: GenerationStatus;
  currentStep: string;
  percent: number;
  totalImages: number;
  completedImages: number;
}
