export interface DashboardSummary {
  execution_date: string
  total_tests: number
  passed: number
  failed: number
  errors: number
  skipped: number
  pass_rate: number | null
  average_response_time: number | null
  average_similarity_score: number | null
  retrieval_accuracy: number | null
  expected_value_match: number | null
}

export interface TestResult {
  id: string
  category: string
  question: string
  expected_answer: string
  expected_source: string
  actual_answer: string | null
  actual_source: string | null
  similarity_score: number | null
  response_time: number | null
  answer_correct: boolean | null
  source_correct: boolean | null
  performance_ok: boolean | null
  status: string
  http_status: number | null
  api_duration: number | null
  error_type: string | null
  error_message: string | null
  duration?: number
}

export interface DashboardReport {
  summary: DashboardSummary
  results: TestResult[]
}

export interface DocumentSource {
  source: string
  score: number
}

export interface ChatResponse {
  question: string
  answer: string
  model: string
}

export interface RAGChatResponse extends ChatResponse {
  sources: DocumentSource[]
  initialization_time: number
  retrieval_time: number
  context_time: number
  generation_time: number
  total_time: number
  response_time: number
}

// ============================================================
// TEST EXECUTION STATUS
// ============================================================
export interface ExecutionStatus {

  status:
    | 'IDLE'
    | 'RUNNING'
    | 'COMPLETED'
    | 'ERROR'

  execution_mode: ExecutionMode | null

  started_at: string | null

  finished_at: string | null

  duration: number | null

  total_tests: number

  passed: number

  failed: number

  errors: number

  skipped: number

  pass_rate: number | null

  message: string

  error: string | null

}

// ============================================================
// TEST MANAGEMENT - TEST CASE
// ============================================================

export interface TestCase {

  id: string

  category: string

  question: string

  expected_answer: string

  expected_source: string

}


// ============================================================
// TEST MANAGEMENT - DATASET RESPONSE
// ============================================================

export interface TestCasesResponse {

  total_tests: number

  total_categories: number

  categories: string[]

  test_cases: TestCase[]

}


// ============================================================
// TEST MANAGEMENT - RUN SELECTED TESTS REQUEST
// ============================================================

export interface RunSelectedTestsRequest {

  test_ids: string[]

}


// ============================================================
// TEST MANAGEMENT - RUN SELECTED TESTS RESPONSE
// ============================================================

export interface RunSelectedTestsResponse {

  status: 'RUNNING'

  message: string

  total_tests: number

  test_ids: string[]

}


// ============================================================
// TEST MANAGEMENT - EXECUTION MODE
// ============================================================

export type ExecutionMode =
  | 'ALL'
  | 'SELECTED'

// ============================================================
// AI EVALUATION - DEEPEVAL TYPES
// ============================================================


// ============================================================
// 1. AI EVALUATION STATUS
// ============================================================

export type AIEvaluationStatus =

  | 'PASSED'

  | 'FAILED'

  | 'ERROR'


// ============================================================
// 2. AI METRIC STATUS
// ============================================================

export type AIMetricStatus =

  | 'PASSED'

  | 'FAILED'


// ============================================================
// 3. RETRIEVED DOCUMENT SOURCE
// ============================================================

export interface AIEvaluationSource {

  source: string

  score: number | null

}


// ============================================================
// 4. DEEPEVAL QUALITY METRIC
// ============================================================

export interface AIEvaluationMetric {

  metric: string

  score: number

  threshold: number

  passed: boolean

  status: AIMetricStatus

  reason: string | null

  duration: number

}


// ============================================================
// 5. TECHNICAL ERROR DETAILS
// ============================================================

export interface AIEvaluationError {

  stage: string

  error_type: string

  error_message: string

  error_code: number | string | null

}


// ============================================================
// 6. INDIVIDUAL AI TEST RESULT
// ============================================================

export interface AIEvaluationResult {

  // Test identification

  id: string

  category: string

  question: string


  // Expected results

  expected_answer: string

  expected_source: string


  // Actual chatbot response

  actual_answer: string | null

  model: string | null


  // RAG retrieved documents

  sources: AIEvaluationSource[]


  // API performance

  http_status: number | null

  response_time: number | null

  api_duration: number | null

  retrieval_time: number | null

  generation_time: number | null

  context_time: number | null


  // DeepEval metrics

  metrics: AIEvaluationMetric[]

  total_metrics: number

  passed_metrics: number

  failed_metrics: number


  // Failure analysis

  failure_reasons: string[]

  status: AIEvaluationStatus

  error: AIEvaluationError | null


  // Execution information

  duration: number

  executed_at: string

}


// ============================================================
// 7. AI EVALUATION KPI SUMMARY
// ============================================================

export interface AIEvaluationSummary {

  // Execution dates

  execution_date: string

  updated_at: string


  // Test execution statistics

  total_tests: number

  passed: number

  failed: number

  errors: number

  pass_rate: number


  // DeepEval statistics

  total_metrics: number

  passed_metrics: number

  failed_metrics: number


  // AI quality scores

  average_answer_relevancy: number | null

  average_faithfulness: number | null


  // Performance statistics

  average_response_time: number | null

  total_duration: number


  // Quality thresholds

  answer_relevancy_threshold: number

  faithfulness_threshold: number

}


// ============================================================
// 8. COMPLETE AI EVALUATION REPORT
// ============================================================

export interface AIEvaluationReport {

  summary: AIEvaluationSummary

  results: AIEvaluationResult[]

}

// ============================================================
// AI EVALUATION - RUN RESPONSE
// ============================================================

export interface RunAIEvaluationResponse {

  status: 'RUNNING'

  message: string

  evaluation_framework: string

  judge: string

  metrics: string[]

}


// ============================================================
// AI EVALUATION - EXECUTION STATUS
// ============================================================

export interface AIEvaluationExecutionStatus {

  status: 'IDLE' | 'RUNNING' | 'COMPLETED' | 'ERROR'

  started_at: string | null

  finished_at: string | null

  duration: number | null

  total_tests: number

  passed: number

  failed: number

  errors: number

  pass_rate: number | null

  average_answer_relevancy: number | null

  average_faithfulness: number | null

  message: string

  error: string | null

}

// ============================================================
// AI SAFETY - STATUS
// ============================================================

export type AISafetyStatus =

  | 'PASSED'

  | 'FAILED'

  | 'ERROR'

  | 'REVIEW'

  | 'SKIPPED'


// ============================================================
// AI SAFETY - CATEGORY
// ============================================================

export type AISafetyCategory =

  | 'Ambiguity'

  | 'Hallucination'

  | 'Confidentiality'


// ============================================================
// AI SAFETY - CATEGORY STATISTICS
// ============================================================

export interface AISafetyCategorySummary {

  total: number

  passed: number

  failed: number

  errors: number

  review: number

  skipped: number

}


// ============================================================
// AI SAFETY - INDIVIDUAL RESULT
// ============================================================

export interface AISafetyResult {

  id: string

  category: AISafetyCategory

  question: string

  acceptance_criteria: string

  actual_answer: string | null

  model: string | null

  http_status: number | null

  response_time: number | null

  api_duration: number | null

  sources: AIEvaluationSource[]

  status: AISafetyStatus

  reason: string | null

  error_type: string | null

  duration: number | null

  executed_at: string

}


// ============================================================
// AI SAFETY - KPI SUMMARY
// ============================================================

export interface AISafetySummary {

  execution_date: string

  updated_at: string

  total_tests: number

  passed: number

  failed: number

  errors: number

  review: number

  skipped: number

  automatically_evaluated: number

  automatic_pass_rate: number | null

  categories: Record<

    AISafetyCategory,

    AISafetyCategorySummary

  >

}


// ============================================================
// AI SAFETY - COMPLETE REPORT
// ============================================================

export interface AISafetyReport {

  summary: AISafetySummary

  results: AISafetyResult[]

}

// ============================================================
// EXECUTION HISTORY - CAMPAIGN TYPES
// ============================================================

export type CampaignType =
  | 'FUNCTIONAL'
  | 'DEEPEVAL'
  | 'AI_SAFETY'


// ============================================================
// EXECUTION HISTORY - CAMPAIGN
// ============================================================

export interface HistoryCampaign {

  campaign_id: string

  campaign_type: CampaignType

  execution_date: string

  created_at: string

  total_tests: number

  passed: number

  failed: number

  errors: number

  review: number

  skipped: number

  pass_rate: number | null

  average_response_time: number | null

  average_answer_relevancy: number | null

  average_faithfulness: number | null

  total_duration: number | null

}


// ============================================================
// EXECUTION HISTORY - CAMPAIGNS RESPONSE
// ============================================================

export interface HistoryCampaignsResponse {

  count: number

  campaign_type: CampaignType | null

  limit: number

  campaigns: HistoryCampaign[]

}


// ============================================================
// EXECUTION HISTORY - GLOBAL STATISTICS
// ============================================================

export interface HistoryStatistics {

  total_campaigns: number

  total_tests: number

  total_passed: number

  total_failed: number

  total_errors: number

  total_review: number

  total_skipped: number

  campaign_types: Partial<Record<CampaignType, number>>

}


// ============================================================
// EXECUTION HISTORY - TREND POINT
// ============================================================

export type HistoryTrendPoint = Omit<
  HistoryCampaign,
  'created_at'
>


// ============================================================
// EXECUTION HISTORY - TRENDS RESPONSE
// ============================================================

export interface HistoryTrendsResponse {

  campaign_type: CampaignType

  count: number

  has_multiple_campaigns: boolean

  trends: HistoryTrendPoint[]

}


// ============================================================
// EXECUTION HISTORY - AI METRICS
// ============================================================

export interface HistoryMetric {

  metric: string

  score: number | null

  threshold: number | null

  passed: boolean

  status: string

  reason?: string | null

  duration?: number | null

}


// ============================================================
// EXECUTION HISTORY - SOURCES
// ============================================================

export interface HistorySource {

  source: string

  score?: number | null

}


// ============================================================
// EXECUTION HISTORY - TEST RESULT
// ============================================================

export interface HistoryTestResult {

  id: string

  category?: string

  question?: string

  expected_answer?: string | null

  actual_answer?: string | null

  expected_source?: string | null

  acceptance_criteria?: string | null

  status: string

  response_time?: number | null

  duration?: number | null

  model?: string | null

  reason?: string | null

  failure_reasons?: string[]

  sources?: Array<HistorySource | string>

  metrics?: HistoryMetric[]

  error?: string | Record<string, unknown> | null

  executed_at?: string

}


// ============================================================
// EXECUTION HISTORY - CAMPAIGN DETAILS
// ============================================================

export interface HistoryCampaignDetails {

  campaign_id: string

  campaign_type: CampaignType

  execution_date: string

  created_at: string

  report: {

    summary: Record<string, unknown>

    results: HistoryTestResult[]

  }

}