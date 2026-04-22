interface EntryCreatedEvent {
  type: 'entry.created'
  moisedId: string
  studentId: string
  studentName: string
  studentCode: string
  mivtzaId: string
  mivtzaTitle: string
  levelLetter: string
  points: number
  loggedAt: string
}

interface LevelUpEvent {
  type: 'student.level_up'
  moisedId: string
  studentId: string
  studentName: string
  fromLevel: string
  toLevel: string
  loggedAt: string
}

interface MissionCompletedEvent {
  type: 'mission.completed'
  moisedId: string
  mivtzaId: string
  mivtzaTitle: string
  completedAt: string
}

interface ThresholdTriggeredEvent {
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
