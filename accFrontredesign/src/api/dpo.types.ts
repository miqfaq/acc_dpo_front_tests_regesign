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