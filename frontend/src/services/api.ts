import axios from 'axios'

import type {

  DashboardReport,
  DashboardSummary,

  ChatResponse,
  RAGChatResponse,

  ExecutionStatus,

  TestCasesResponse,
  RunSelectedTestsRequest,
  RunSelectedTestsResponse,

  AIEvaluationReport,
  AIEvaluationSummary,
  AIEvaluationResult,

  RunAIEvaluationResponse,
  AIEvaluationExecutionStatus,

  AISafetyReport,
  AISafetySummary,
  AISafetyResult,

    CampaignType,
    HistoryCampaignsResponse,
    HistoryStatistics,
    HistoryTrendsResponse,
    HistoryCampaignDetails,

} from '../types'


// ============================================================
// 1. CONFIGURATION DE L'API
// ============================================================

const API_BASE_URL = 'http://127.0.0.1:8000'

const DEFAULT_TIMEOUT = 15000

const CHAT_TIMEOUT = 60000


// ============================================================
// 2. INITIALISATION DU CLIENT AXIOS
// ============================================================

const api = axios.create({

  baseURL: API_BASE_URL,

  timeout: DEFAULT_TIMEOUT,

  headers: {

    'Content-Type': 'application/json',

  },

})


// ============================================================
// 3. CONFIGURATION DES HEADERS D'EXECUTION
// ============================================================

const executionHeaders = {

  'X-SmartQA': 'run',

}


// ============================================================
// 4. DASHBOARD - GET TEST RESULTS
// ============================================================

export const getDashboardResults =
  async (): Promise<DashboardReport> => {

    const response = await api.get<DashboardReport>(

      '/dashboard/results'

    )

    return response.data
  }


// ============================================================
// 5. DASHBOARD - GET KPI SUMMARY
// ============================================================

export const getDashboardSummary =
  async (): Promise<DashboardSummary> => {

    const response = await api.get<DashboardSummary>(

      '/dashboard/summary'

    )

    return response.data
  }


// ============================================================
// 6. AI PLAYGROUND - CHATBOT WITHOUT RAG
// ============================================================

export const sendChatMessage = async (

  question: string

): Promise<ChatResponse> => {

  const response = await api.post<ChatResponse>(

    '/chat',

    {

      question,

    },

    {

      timeout: CHAT_TIMEOUT,

    }

  )

  return response.data
}


// ============================================================
// 7. AI PLAYGROUND - CHATBOT WITH RAG
// ============================================================

export const sendRAGMessage = async (

  question: string

): Promise<RAGChatResponse> => {

  const response = await api.post<RAGChatResponse>(

    '/chat/rag',

    {

      question,

    },

    {

      timeout: CHAT_TIMEOUT,

    }

  )

  return response.data
}


// ============================================================
// 8. TEST EXECUTION - RESPONSE TYPE
// ============================================================

export interface RunTestsResponse {

  status: 'RUNNING'

  message: string

}


// ============================================================
// 9. TEST EXECUTION - RUN ALL TESTS
// ============================================================

export const runAllTests =
  async (): Promise<RunTestsResponse> => {

    const response = await api.post<RunTestsResponse>(

      '/tests/run-all',

      null,

      {

        headers: executionHeaders,

      }

    )

    return response.data
  }


// ============================================================
// 10. TEST EXECUTION - GET EXECUTION STATUS
// ============================================================

export const getExecutionStatus =
  async (): Promise<ExecutionStatus> => {

    const response = await api.get<ExecutionStatus>(

      '/tests/status'

    )

    return response.data
  }


// ============================================================
// 11. TEST MANAGEMENT - GET ALL TEST CASES
// ============================================================

export const getTestCases =
  async (): Promise<TestCasesResponse> => {

    const response = await api.get<TestCasesResponse>(

      '/tests/cases'

    )

    return response.data
  }


// ============================================================
// 12. TEST MANAGEMENT - RUN SELECTED TESTS
// ============================================================

export const runSelectedTests = async (

  testIds: string[]

): Promise<RunSelectedTestsResponse> => {


  // Vérification de la sélection

  if (

    !Array.isArray(testIds) ||

    testIds.length === 0

  ) {

    throw new Error(
      'Please select at least one test case.'
    )

  }


  // Vérification des identifiants

  const invalidIds = testIds.filter(

    (id) =>

      typeof id !== 'string' ||

      !/^TC-[0-9]+$/.test(id)

  )


  if (invalidIds.length > 0) {

    throw new Error(
      'Invalid test case identifiers.'
    )

  }


  // Vérification des doublons

  const uniqueIds = new Set(testIds)


  if (uniqueIds.size !== testIds.length) {

    throw new Error(
      'Duplicate test cases are not allowed.'
    )

  }


  // Préparation du corps de la requête

  const payload: RunSelectedTestsRequest = {

    test_ids: testIds,

  }


  // Appel de l'API FastAPI

  const response =
    await api.post<RunSelectedTestsResponse>(

      '/tests/run-selected',

      payload,

      {

        headers: executionHeaders,

      }

    )


  return response.data

}


// ============================================================
// 13. AI EVALUATION - GET COMPLETE DEEPEVAL REPORT
// ============================================================

export const getAIEvaluationResults =
  async (): Promise<AIEvaluationReport> => {

    const response = await api.get<AIEvaluationReport>(

      '/ai-evaluation/results'

    )

    return response.data
  }


// ============================================================
// 14. AI EVALUATION - GET QUALITY KPI SUMMARY
// ============================================================

export const getAIEvaluationSummary =
  async (): Promise<AIEvaluationSummary> => {

    const response = await api.get<AIEvaluationSummary>(

      '/ai-evaluation/summary'

    )

    return response.data
  }


// ============================================================
// 15. AI EVALUATION - GET INDIVIDUAL TEST DETAILS
// ============================================================

export const getAIEvaluationTestDetails = async (

  testId: string

): Promise<AIEvaluationResult> => {


  // Vérification de l'identifiant

  if (

    typeof testId !== 'string' ||

    !testId.trim()

  ) {

    throw new Error(
      'Test case ID is required.'
    )

  }


  // Normalisation de l'identifiant

  const normalizedTestId = testId

    .trim()

    .toUpperCase()


  // Validation du format TC-001

  if (!/^TC-[0-9]+$/.test(normalizedTestId)) {

    throw new Error(
      'Invalid test case ID format.'
    )

  }


  // Récupération du résultat DeepEval

  const response = await api.get<AIEvaluationResult>(

    `/ai-evaluation/results/${encodeURIComponent(normalizedTestId)}`

  )


  return response.data

}


// ============================================================
// 16. HEALTH CHECK
// ============================================================

export const getHealthStatus =
  async (): Promise<{ status: string }> => {

    const response = await api.get<{ status: string }>(

      '/health'

    )

    return response.data
  }


// ============================================================
// AI EVALUATION - RUN DEEPEVAL CAMPAIGN
// ============================================================

export const runAIEvaluation =
  async (): Promise<RunAIEvaluationResponse> => {

    const response =
      await api.post<RunAIEvaluationResponse>(

        '/ai-evaluation/run',

        null,

        {

          headers: executionHeaders,

        }

      )

    return response.data

  }


// ============================================================
// AI EVALUATION - GET EXECUTION STATUS
// ============================================================

export const getAIEvaluationExecutionStatus =
  async (): Promise<AIEvaluationExecutionStatus> => {

    const response =
      await api.get<AIEvaluationExecutionStatus>(

        '/ai-evaluation/status'

      )

    return response.data

  }


// ============================================================
// AI SAFETY - GET COMPLETE REPORT
// ============================================================

export const getAISafetyResults =
  async (): Promise<AISafetyReport> => {

    const response = await api.get<AISafetyReport>(

      '/ai-safety/results'

    )

    return response.data

  }


// ============================================================
// AI SAFETY - GET KPI SUMMARY
// ============================================================

export const getAISafetySummary =
  async (): Promise<AISafetySummary> => {

    const response = await api.get<AISafetySummary>(

      '/ai-safety/summary'

    )

    return response.data

  }


// ============================================================
// AI SAFETY - GET TEST DETAILS
// ============================================================

export const getAISafetyTestDetails = async (

  testId: string

): Promise<AISafetyResult> => {

  const normalizedId = testId.trim().toUpperCase()


  if (!/^QA-[0-9]+$/.test(normalizedId)) {

    throw new Error(

      'Invalid qualitative test ID.'

    )

  }


  const response = await api.get<AISafetyResult>(

    `/ai-safety/results/${encodeURIComponent(normalizedId)}`

  )


  return response.data

}

// ============================================================
// EXECUTION HISTORY - GET CAMPAIGNS
// ============================================================

export const getHistoryCampaigns = async (

  campaignType?: CampaignType,

  limit: number = 100

): Promise<HistoryCampaignsResponse> => {

  const response =
    await api.get<HistoryCampaignsResponse>(

      '/history/campaigns',

      {
        params: {

          campaign_type: campaignType,

          limit,

        },
      }

    )

  return response.data

}


// ============================================================
// EXECUTION HISTORY - GET GLOBAL STATISTICS
// ============================================================

export const getHistoryStatistics =
  async (): Promise<HistoryStatistics> => {

    const response =
      await api.get<HistoryStatistics>(
        '/history/statistics'
      )

    return response.data

  }


// ============================================================
// EXECUTION HISTORY - GET CAMPAIGN DETAILS
// ============================================================

export const getHistoryCampaignDetails = async (

  campaignId: string

): Promise<HistoryCampaignDetails> => {

  if (!campaignId.trim()) {

    throw new Error(
      'Campaign ID is required.'
    )

  }

  const response =
    await api.get<HistoryCampaignDetails>(

      `/history/campaigns/${encodeURIComponent(
        campaignId
      )}`

    )

  return response.data

}


// ============================================================
// EXECUTION HISTORY - GET PERFORMANCE TRENDS
// ============================================================

export const getHistoryTrends = async (

  campaignType: CampaignType = 'FUNCTIONAL',

  limit: number = 30

): Promise<HistoryTrendsResponse> => {

  const response =
    await api.get<HistoryTrendsResponse>(

      '/history/trends',

      {
        params: {

          campaign_type: campaignType,

          limit,

        },
      }

    )

  return response.data

}
// ============================================================
// 17. EXPORT DU CLIENT AXIOS
// ============================================================

export default api