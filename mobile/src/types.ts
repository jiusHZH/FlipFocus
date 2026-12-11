export type PlantSpecies = 'fern' | 'monstera' | 'sprout' | 'cactus' | 'bonsai' | 'bamboo';
export type SessionStatus = 'completed' | 'interrupted';

export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface Subject {
  id: number;
  name: string;
  color: string;
  weeklyGoalMinutes: number;
  plantSpecies: PlantSpecies;
  weeklyCompletedMinutes: number;
  totalSessions: number;
  createdAt: string;
  updatedAt: string;
}

export interface FocusSession {
  id: number;
  subjectId: number;
  subjectName: string;
  subjectColor: string;
  plantSpecies: PlantSpecies;
  plannedMinutes: number;
  actualSeconds: number;
  status: SessionStatus;
  note: string;
  startedAt: string;
  endedAt: string;
  createdAt: string;
}

export interface PlanetStage {
  level: number;
  name: string;
  nextLevelMinutes: number;
}

export interface StatsSummary {
  totalSessions: number;
  completedSessions: number;
  interruptedSessions: number;
  completionRate: number;
  totalFocusedMinutes: number;
  longestStreakDays: number;
  currentStreakDays: number;
  plantsGrown: number;
  planetStage: PlanetStage;
  dailyMinutes: Array<{ date: string; label: string; minutes: number }>;
  subjectBreakdown: Array<{
    subjectId: number;
    name: string;
    color: string;
    plantSpecies: PlantSpecies;
    minutes: number;
    sessions: number;
  }>;
}

export interface AuthResponse {
  token: string;
  user: User;
}
