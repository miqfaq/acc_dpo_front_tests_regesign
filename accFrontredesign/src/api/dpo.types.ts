export type DpoHealth = {
  status: 'ok'
}

export type RecommendationRequest = {
  preferences?: {
    max_price?: number | null
    languages?: string[]
    hours_per_week?: number | null
  }
}

export type RecommendedCourse = {
  rank: number
  label: 'best' | 'extra'
  course_id: number
  title: string
  url: string
  provider: string
  price: number
  duration_h: number | null
  contribution: number
  score: number
  rationale: string
}

export type Recommendation = {
  recommendation_id: number
  user_id: string
  mode: 'gaps' | 'growth'
  created_at: string
  total_contribution: number
  courses: RecommendedCourse[]
}

export type EnrollmentStatus = 'enrolled' | 'in_progress' | 'completed'
export type EnrollmentNextStatus = Exclude<EnrollmentStatus, 'enrolled'>

export type EnrollmentRequest = {
  recommendation_id: number
  course_id: number
}

export type Enrollment = {
  id: number
  recommendation_id: number
  course_id: number
  status: EnrollmentStatus
  created_at: string
  started_at: string | null
  completed_at: string | null
}

export type SkillReassessmentStatus =
  | 'ready'
  | 'awaiting_retest'
  | 'no_baseline'
  | 'no_current_skill'

export type SkillReassessment = {
  skill: string
  status: SkillReassessmentStatus
  before_level: number | null
  after_level: number | null
  delta: number | null
  reassessed_at: string | null
}

export type Reassessment = {
  enrollment_id: number
  course_id: number
  completed_at: string
  skills: SkillReassessment[]
}