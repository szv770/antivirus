import type { LevelLetter } from './mivtza'

export interface EntryCreatedEvent {
  type: 'entry.created'
  moisedId: string
  studentId: string
  studentName: string
  studentCode: string
  mivtzaId: string
  mivtzaTitle: string
  levelLetter: LevelLetter
  points: number
  loggedAt: string
}

export interface LevelUpEvent {
  type: 'student.level_up'
  moisedId: string
  studentId: string
  studentName: string
  fromLevel: LevelLetter
  toLevel: LevelLetter
  loggedAt: string
}

export interface MissionCompletedEvent {
  type: 'mission.completed'
  moisedId: string
  mivtzaId: string
  mivtzaTitle: string
  completedAt: string
}

export interface ThresholdTriggeredEvent {
  type: 'threshold.triggered'
  moisedId: string
  studentId: string
  studentName: string
  ruleId: string
  badgeLabel: string
  triggeredAt: string
}

export type SSEEvent =
  | EntryCreatedEvent
  | LevelUpEvent
  | MissionCompletedEvent
  | ThresholdTriggeredEvent
