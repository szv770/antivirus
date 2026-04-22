export type MissionType = 'BINARY' | 'QUANTITATIVE' | 'TIME_BASED'

export type LevelLetter = 'ALEF' | 'BET' | 'GIMEL' | 'DALET' | 'HEY'

export type LevelColor = 'gold' | 'blue' | 'violet' | 'pink' | 'emerald'

export interface Level {
  id: string
  mivtzaId: string
  letter: LevelLetter
  nameHeb: string
  minPoints: number
  maxPoints: number | null
  color: LevelColor
}

export interface Mivtza {
  id: string
  moisedId: string
  title: string
  titleHeb: string
  type: MissionType
  startDate: Date
  endDate: Date
  hebStart: string
  isActive: boolean
  levels: Level[]
  createdAt: Date
}

export interface MissionEntry {
  id: string
  moisedId: string
  mivtzaId: string
  studentId: string
  levelId: string
  points: number
  loggedBy: string
  loggedAt: Date
  note: string | null
}

export type ThresholdOperator = 'GT' | 'LT' | 'GTE' | 'LTE' | 'EQ'

export type ThresholdField =
  | 'points'
  | 'streak_days'
  | 'entry_count'
  | 'level'

export type ThresholdCondition =
  | { field: Exclude<ThresholdField, 'level'>; operator: ThresholdOperator; value: number }
  | { field: 'level'; operator: ThresholdOperator; value: LevelLetter }

export interface ThresholdRule {
  id: string
  mivtzaId: string
  name: string
  conditions: ThresholdCondition[]
  badgeLabel: string
  isActive: boolean
}

export interface ParsedCommand {
  moisedId: string
  studentCode: string
  missionCode: string
  points: number
  rawInput: string
}

export interface Student {
  id: string
  moisedId: string
  firstName: string
  lastName: string
  nameHeb: string | null
  code: string
  grade: string | null
  createdAt: Date
}
