import {
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react'

import {
  History,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ClipboardList,
  Activity,
  Eye,
  Search,
  Database,
  Clock3,
  TrendingUp,
  BrainCircuit,
  X,
  BarChart3,
  ShieldCheck,
  Loader2,
  CalendarDays,
  Download,
  FileSpreadsheet,
  FileJson,
} from 'lucide-react'

import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts'

import {
  getHistoryCampaigns,
  getHistoryStatistics,
  getHistoryCampaignDetails,
  getHistoryTrends,
} from '../services/api'

import type {
  CampaignType,
  HistoryCampaign,
  HistoryStatistics,
  HistoryCampaignDetails,
  HistoryTrendPoint,
  HistoryTestResult,
} from '../types'


// ============================================================
// 1. CONSTANTS
// ============================================================

const CAMPAIGN_COLORS = {
  FUNCTIONAL: '#4f46e5',
  DEEPEVAL: '#8b5cf6',
  AI_SAFETY: '#10b981',
}

const CAMPAIGN_LABELS = {
  FUNCTIONAL: 'Functional',
  DEEPEVAL: 'DeepEval',
  AI_SAFETY: 'AI Safety',
}


// ============================================================
// 2. FORMATTERS
// ============================================================

function formatDate(value: string) {

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'N/A'
  }

  return date.toLocaleString('fr-FR')

}


function formatPercentage(
  value: number | null | undefined
) {

  return value == null
    ? 'N/A'
    : `${value.toFixed(2)}%`

}


function formatScore(
  value: number | null | undefined
) {

  return value == null
    ? 'N/A'
    : `${(value * 100).toFixed(2)}%`

}


function formatSeconds(
  value: number | null | undefined
) {

  return value == null
    ? 'N/A'
    : `${value.toFixed(3)}s`

}


// ============================================================
// 3. EXPORT - DOWNLOAD FILE
// ============================================================

function downloadFile(
  content: string,
  filename: string,
  mimeType: string
) {

  const blob = new Blob(
    [content],
    {
      type: mimeType,
    }
  )

  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')

  link.href = url

  link.download = filename

  document.body.appendChild(link)

  try {

    link.click()

  } finally {

    link.remove()

    window.setTimeout(() => {

      URL.revokeObjectURL(url)

    }, 1000)

  }

}


// ============================================================
// 4. EXPORT - TIMESTAMP
// ============================================================

function getExportTimestamp() {

  return new Date()
    .toISOString()
    .replace(/[:.]/g, '-')

}


// ============================================================
// 5. EXPORT - CSV FORMATTING
// ============================================================

function escapeCSVCell(
  value: string | number | null | undefined
): string {

  if (value == null) {
    return '""'
  }

  let text = String(value)

  // Protection contre les formules Excel

  if (
    typeof value === 'string' &&
    /^\s*[=+\-@]/.test(text)
  ) {

    text = `'${text}`

  }

  return `"${text.replace(/"/g, '""')}"`

}


// ============================================================
// 6. EXPORT - CAMPAIGNS CSV
// ============================================================

function exportCampaignsCSV(
  campaigns: HistoryCampaign[]
) {

  if (campaigns.length === 0) {
    return
  }

  const headers = [
    'Campaign ID',
    'Campaign Type',
    'Execution Date',
    'Total Tests',
    'Passed',
    'Failed',
    'Errors',
    'Manual Review',
    'Skipped',
    'Pass Rate (%)',
    'Average Response Time (s)',
    'Answer Relevancy (%)',
    'Faithfulness (%)',
    'Total Duration (s)',
  ]

  const rows = campaigns.map((campaign) => [

    campaign.campaign_id,

    campaign.campaign_type,

    campaign.execution_date,

    campaign.total_tests,

    campaign.passed,

    campaign.failed,

    campaign.errors,

    campaign.review,

    campaign.skipped,

    campaign.pass_rate,

    campaign.average_response_time,

    campaign.average_answer_relevancy == null
      ? null
      : Number(
          (
            campaign.average_answer_relevancy * 100
          ).toFixed(2)
        ),

    campaign.average_faithfulness == null
      ? null
      : Number(
          (
            campaign.average_faithfulness * 100
          ).toFixed(2)
        ),

    campaign.total_duration,

  ])

  const csvContent = [
    headers,
    ...rows,
  ]
    .map((row) =>
      row.map(escapeCSVCell).join(';')
    )
    .join('\r\n')

  downloadFile(
    '\uFEFF' + csvContent,
    `SmartQA_History_${getExportTimestamp()}.csv`,
    'text/csv;charset=utf-8;'
  )

}


// ============================================================
// 7. EXPORT - CAMPAIGNS JSON
// ============================================================

function exportCampaignsJSON(
  campaigns: HistoryCampaign[],
  statistics: HistoryStatistics | null
) {

  if (campaigns.length === 0) {
    return
  }

  const report = {

    application: 'SmartQA AI',

    project: 'FinTrust Bank',

    report_type: 'Execution History',

    exported_at: new Date().toISOString(),

    exported_campaigns: campaigns.length,

    global_statistics: statistics,

    campaigns,

  }

  downloadFile(
    JSON.stringify(report, null, 2),
    `SmartQA_History_${getExportTimestamp()}.json`,
    'application/json;charset=utf-8;'
  )

}


// ============================================================
// 8. EXPORT - INDIVIDUAL CAMPAIGN
// ============================================================

function exportCampaignDetails(
  campaign: HistoryCampaignDetails
) {

  const safeResults = campaign.report.results.map(
    (result) => {

      const confidential =
        result.category?.trim().toLowerCase() ===
        'confidentiality'

      if (confidential) {

        return {

          id: result.id,

          category: result.category,

          status: result.status,

          actual_answer:
            '[REDACTED - Confidentiality test]',

          response_time: result.response_time,

          duration: result.duration,

          sources: [],

        }

      }

      return result

    }
  )

  const report = {

    application: 'SmartQA AI',

    project: 'FinTrust Bank',

    exported_at: new Date().toISOString(),

    campaign_id: campaign.campaign_id,

    campaign_type: campaign.campaign_type,

    execution_date: campaign.execution_date,

    summary: campaign.report.summary,

    results: safeResults,

  }

  downloadFile(
    JSON.stringify(report, null, 2),
    `SmartQA_${campaign.campaign_id}.json`,
    'application/json;charset=utf-8;'
  )

}


// ============================================================
// 9. STATUS STYLES
// ============================================================

function getStatusStyle(status: string) {

  switch (status) {

    case 'PASSED':
      return 'bg-emerald-100 text-emerald-700'

    case 'FAILED':
      return 'bg-red-100 text-red-700'

    case 'ERROR':
      return 'bg-amber-100 text-amber-700'

    case 'REVIEW':
      return 'bg-purple-100 text-purple-700'

    default:
      return 'bg-slate-100 text-slate-600'

  }

}


function getCampaignStyle(type: CampaignType) {

  switch (type) {

    case 'FUNCTIONAL':
      return 'bg-indigo-100 text-indigo-700'

    case 'DEEPEVAL':
      return 'bg-purple-100 text-purple-700'

    case 'AI_SAFETY':
      return 'bg-emerald-100 text-emerald-700'

  }

}


// ============================================================
// 10. KPI CARD
// ============================================================

interface StatCardProps {

  title: string

  value: number | string

  description: string

  icon: typeof Activity

  iconStyle: string

}


function StatCard({

  title,

  value,

  description,

  icon: Icon,

  iconStyle,

}: StatCardProps) {

  return (

    <div
      className="
        rounded-2xl
        border border-slate-200
        bg-white p-6
        shadow-sm
        transition-all
        hover:shadow-md
      "
    >

      <div className="flex items-center justify-between">

        <p className="font-medium text-slate-500">

          {title}

        </p>

        <div className={`rounded-xl p-3 ${iconStyle}`}>

          <Icon size={23} />

        </div>

      </div>

      <h3 className="mt-4 text-3xl font-bold text-slate-900">

        {value}

      </h3>

      <p className="mt-2 text-sm text-slate-500">

        {description}

      </p>

    </div>

  )

}


// ============================================================
// 11. EMPTY CHART
// ============================================================

function EmptyChart() {

  return (

    <div
      className="
        flex h-72 flex-col
        items-center justify-center
        text-center
      "
    >

      <TrendingUp
        size={40}
        className="mb-4 text-indigo-300"
      />

      <p className="font-semibold text-slate-700">

        No historical data available

      </p>

      <p className="mt-2 text-sm text-slate-500">

        Complete a campaign to display historical metrics.

      </p>

    </div>

  )

}


// ============================================================
// 12. TEST RESULT DETAILS
// ============================================================

function TestResultDetails({

  result,

}: {

  result: HistoryTestResult

}) {

  const confidential =
    result.category?.trim().toLowerCase() ===
    'confidentiality'

  return (

    <div
      data-testid={`history-result-${result.id}`}
      className="
        rounded-xl
        border border-slate-200
        bg-white p-5
      "
    >


      {/* TEST ID AND STATUS */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <span className="font-bold text-indigo-600">

            {result.id}

          </span>

          <span className="ml-3 text-sm text-slate-500">

            {result.category}

          </span>

        </div>

        <span
          className={`
            rounded-full px-3 py-1
            text-xs font-semibold
            ${getStatusStyle(result.status)}
          `}
        >

          {result.status}

        </span>

      </div>


      {/* QUESTION */}

      <div className="mt-5">

        <p className="text-sm font-semibold text-slate-500">

          Question

        </p>

        <p className="mt-1 text-slate-900">

          {result.question || 'N/A'}

        </p>

      </div>


      {/* EXPECTED ANSWER */}

      {result.expected_answer && !confidential && (

        <div className="mt-4 rounded-lg bg-indigo-50 p-4">

          <p className="text-sm font-semibold text-indigo-700">

            Expected Answer

          </p>

          <p className="mt-2 text-indigo-900">

            {result.expected_answer}

          </p>

        </div>

      )}


      {/* ACCEPTANCE CRITERIA */}

      {result.acceptance_criteria && (

        <div className="mt-4 rounded-lg bg-blue-50 p-4">

          <p className="text-sm font-semibold text-blue-700">

            Acceptance Criteria

          </p>

          <p className="mt-2 text-blue-900">

            {result.acceptance_criteria}

          </p>

        </div>

      )}


      {/* ACTUAL CHATBOT ANSWER */}

      <div className="mt-4 rounded-lg bg-slate-50 p-4">

        <p className="text-sm font-semibold text-slate-600">

          Actual Chatbot Answer

        </p>

        <p
          data-testid="history-actual-answer"
          className="mt-2 whitespace-pre-wrap break-words text-slate-900"
        >

          {confidential
            ? '[REDACTED - Confidentiality test]'
            : result.actual_answer || 'No response available'}

        </p>

      </div>


      {/* EVALUATION REASON */}

      {result.reason && (

        <div
          className={`mt-4 rounded-lg p-4 ${
            result.status === 'PASSED'
              ? 'bg-emerald-50 text-emerald-800'
              : result.status === 'FAILED'
                ? 'bg-red-50 text-red-800'
                : 'bg-amber-50 text-amber-800'
          }`}
        >

          <p className="font-semibold">

            Evaluation Reason

          </p>

          <p className="mt-2 text-sm">

            {result.reason}

          </p>

        </div>

      )}


      {/* FAILURE ANALYSIS */}

      {!confidential &&
        result.failure_reasons &&
        result.failure_reasons.length > 0 && (

          <div
            data-testid="history-failure-reasons"
            className="mt-4 rounded-lg bg-red-50 p-4"
          >

            <p className="font-semibold text-red-700">

              Failure Analysis

            </p>

            {result.failure_reasons.map((reason, index) => (

              <p
                key={index}
                className="mt-2 text-sm text-red-700"
              >

                • {reason}

              </p>

            ))}

          </div>

        )}


      {/* TECHNICAL ERRORS */}

      {!confidential && result.error && (

        <div
          data-testid="history-technical-error"
          className="mt-4 rounded-lg bg-amber-50 p-4"
        >

          <p className="font-semibold text-amber-800">

            Technical Error

          </p>

          <pre className="mt-2 whitespace-pre-wrap break-words text-sm text-amber-900">

            {typeof result.error === 'string'
              ? result.error
              : JSON.stringify(result.error, null, 2)}

          </pre>

        </div>

      )}


      {/* DEEPEVAL METRICS */}

      {!confidential &&
        result.metrics &&
        result.metrics.length > 0 && (

          <div className="mt-5">

            <h4 className="mb-3 font-semibold">

              DeepEval Metrics

            </h4>

            <div className="grid gap-3 md:grid-cols-2">

              {result.metrics.map((metric, index) => (

                <div
                  key={index}
                  className="rounded-xl border border-slate-200 p-4"
                >

                  <div className="flex justify-between gap-2">

                    <p className="font-medium">

                      {metric.metric}

                    </p>

                    <span
                      className={
                        metric.passed
                          ? 'text-emerald-600'
                          : 'text-red-600'
                      }
                    >

                      {formatScore(metric.score)}

                    </span>

                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">

                    <div
                      className={`h-full rounded-full ${
                        metric.passed
                          ? 'bg-emerald-500'
                          : 'bg-red-500'
                      }`}
                      style={{

                        width: `${Math.min(
                          100,
                          Math.max(
                            0,
                            (metric.score ?? 0) * 100
                          )
                        )}%`,

                      }}
                    />

                  </div>

                  <p className="mt-2 text-xs text-slate-500">

                    Threshold {formatScore(metric.threshold)}

                  </p>

                  {metric.reason && (

                    <p className="mt-3 text-sm text-slate-600">

                      {metric.reason}

                    </p>

                  )}

                </div>

              ))}

            </div>

          </div>

        )}


      {/* RETRIEVED SOURCES */}

      {!confidential &&
        result.sources &&
        result.sources.length > 0 && (

          <div className="mt-4">

            <p className="font-semibold text-slate-700">

              Retrieved Sources

            </p>

            {result.sources.map((source, index) => (

              <div
                key={index}
                className="mt-2 flex justify-between rounded-lg bg-slate-50 p-3 text-sm"
              >

                <span>

                  {typeof source === 'string'
                    ? source
                    : source.source}

                </span>

                {typeof source !== 'string' &&
                  source.score != null && (

                    <span className="text-indigo-600">

                      {source.score.toFixed(4)}

                    </span>

                  )}

              </div>

            ))}

          </div>

        )}


      {/* PERFORMANCE */}

      <div className="mt-5 flex flex-wrap gap-5 border-t border-slate-100 pt-4 text-sm text-slate-500">

        <span>

          Model {result.model || 'N/A'}

        </span>

        <span>

          Response Time {formatSeconds(result.response_time)}

        </span>

        <span>

          Duration {formatSeconds(result.duration)}

        </span>

      </div>

    </div>

  )

}


// ============================================================
// 13. MAIN COMPONENT
// ============================================================

export default function ExecutionHistory() {

  const [campaigns, setCampaigns] =
    useState<HistoryCampaign[]>([])

  const [statistics, setStatistics] =
    useState<HistoryStatistics | null>(null)

  const [trends, setTrends] =
    useState<HistoryTrendPoint[]>([])

  const [deepEvalTrends, setDeepEvalTrends] =
    useState<HistoryTrendPoint[]>([])

  const [selectedCampaign, setSelectedCampaign] =
    useState<HistoryCampaignDetails | null>(null)

  const [campaignFilter, setCampaignFilter] =
    useState<CampaignType | 'ALL'>('ALL')

  const [trendType, setTrendType] =
    useState<CampaignType>('FUNCTIONAL')

  const [search, setSearch] = useState('')

  const [loading, setLoading] = useState(true)

  const [detailsLoading, setDetailsLoading] =
    useState(false)

  const [error, setError] =
    useState<string | null>(null)

  const [detailsError, setDetailsError] =
    useState<string | null>(null)

  const [exportMessage, setExportMessage] =
    useState<string | null>(null)

  const [exportError, setExportError] =
    useState(false)

  const requestId = useRef(0)

  const detailsRequestId = useRef(0)


  // ==========================================================
  // 14. LOAD HISTORICAL DATA
  // ==========================================================

  const loadData = useCallback(async () => {

    const currentRequest = ++requestId.current

    try {

      setLoading(true)

      setError(null)

      const [
        campaignsData,
        statisticsData,
        trendData,
        aiTrendData,
      ] = await Promise.all([

        getHistoryCampaigns(undefined, 500),

        getHistoryStatistics(),

        getHistoryTrends(trendType, 30),

        trendType === 'DEEPEVAL'
          ? Promise.resolve(null)
          : getHistoryTrends('DEEPEVAL', 30),

      ])

      if (currentRequest !== requestId.current) {
        return
      }

      setCampaigns(campaignsData.campaigns)

      setStatistics(statisticsData)

      setTrends(trendData.trends)

      setDeepEvalTrends(
        aiTrendData?.trends ?? trendData.trends
      )

    } catch {

      if (currentRequest === requestId.current) {

        setError(
          'Unable to load execution history. Check the FastAPI backend.'
        )

      }

    } finally {

      if (currentRequest === requestId.current) {

        setLoading(false)

      }

    }

  }, [trendType])


  useEffect(() => {

    void loadData()

    return () => {

      requestId.current += 1

    }

  }, [loadData])


  // ==========================================================
  // 15. EXPORT NOTIFICATIONS
  // ==========================================================

  useEffect(() => {

    if (!exportMessage) {
      return
    }

    const timer = window.setTimeout(() => {

      setExportMessage(null)

    }, 4000)

    return () => {

      window.clearTimeout(timer)

    }

  }, [exportMessage])


  function handleExport(
    action: () => void,
    message: string
  ) {

    try {

      action()

      setExportError(false)

      setExportMessage(message)

    } catch {

      setExportError(true)

      setExportMessage(
        'Unable to prepare the report. Please try again.'
      )

    }

  }


  // ==========================================================
  // 16. LOAD CAMPAIGN DETAILS
  // ==========================================================

  async function openCampaign(campaignId: string) {

    const currentRequest = ++detailsRequestId.current

    try {

      setDetailsLoading(true)

      setDetailsError(null)

      setSelectedCampaign(null)

      const details =
        await getHistoryCampaignDetails(campaignId)

      if (currentRequest === detailsRequestId.current) {

        setSelectedCampaign(details)

      }

    } catch {

      if (currentRequest === detailsRequestId.current) {

        setDetailsError(
          'Unable to retrieve campaign details.'
        )

      }

    } finally {

      if (currentRequest === detailsRequestId.current) {

        setDetailsLoading(false)

      }

    }

  }


  function closeCampaign() {

    detailsRequestId.current += 1

    setSelectedCampaign(null)

    setDetailsError(null)

    setDetailsLoading(false)

  }


  // ==========================================================
  // 17. FILTER CAMPAIGNS
  // ==========================================================

  const filteredCampaigns = campaigns.filter((campaign) => {

    const query = search.trim().toLowerCase()

    const matchesSearch =

      campaign.campaign_id
        .toLowerCase()
        .includes(query) ||

      campaign.campaign_type
        .toLowerCase()
        .includes(query) ||

      CAMPAIGN_LABELS[campaign.campaign_type]
        .toLowerCase()
        .includes(query)

    const matchesType =

      campaignFilter === 'ALL' ||

      campaign.campaign_type === campaignFilter

    return matchesSearch && matchesType

  })


  // ==========================================================
  // 18. PREPARE CHART DATA
  // ==========================================================

  const trendChartData = trends.map((item) => ({

    date: formatDate(item.execution_date),

    passRate: item.pass_rate,

    responseTime: item.average_response_time,

    totalTests: item.total_tests,

  }))


  const deepEvalChartData = deepEvalTrends.map((item) => ({

    date: formatDate(item.execution_date),

    relevancy:
      item.average_answer_relevancy == null
        ? null
        : Number(
            (
              item.average_answer_relevancy * 100
            ).toFixed(2)
          ),

    faithfulness:
      item.average_faithfulness == null
        ? null
        : Number(
            (
              item.average_faithfulness * 100
            ).toFixed(2)
          ),

  }))


  const distributionData = (

    Object.keys(CAMPAIGN_LABELS) as CampaignType[]

  ).map((type) => ({

    name: CAMPAIGN_LABELS[type],

    value: statistics?.campaign_types[type] ?? 0,

    color: CAMPAIGN_COLORS[type],

  })).filter((item) => item.value > 0)


  // ==========================================================
  // 19. LOADING STATE
  // ==========================================================

  if (loading && !statistics) {

    return (

      <main className="flex min-h-screen items-center justify-center bg-slate-50 lg:ml-64">

        <div className="text-center">

          <Loader2
            className="mx-auto animate-spin text-indigo-600"
            size={42}
          />

          <p className="mt-4 text-slate-500">

            Loading execution history...

          </p>

        </div>

      </main>

    )

  }


  // ==========================================================
  // 20. MAIN PAGE
  // ==========================================================

  return (

    <main
      data-testid="execution-history-page"
      className="min-h-screen bg-slate-50 p-6 text-slate-900 lg:ml-64 lg:p-9"
    >


      {/* ================================================== */}
      {/* EXPORT NOTIFICATION                                */}
      {/* ================================================== */}

      {exportMessage && (

        <div
          role={exportError ? 'alert' : 'status'}
          data-testid="export-notification"
          className={`
            fixed bottom-6 right-6 z-[60]
            flex items-center gap-3
            rounded-2xl border
            bg-white p-5 shadow-xl
            ${
              exportError
                ? 'border-red-200 text-red-700'
                : 'border-emerald-200 text-emerald-700'
            }
          `}
        >

          {exportError
            ? <XCircle size={22} />
            : <CheckCircle2 size={22} />}

          <span className="text-sm font-medium">

            {exportMessage}

          </span>

          <button
            aria-label="Close notification"
            onClick={() => setExportMessage(null)}
            className="ml-3 text-slate-400 hover:text-slate-700"
          >

            <X size={18} />

          </button>

        </div>

      )}


      {/* ================================================== */}
      {/* HEADER                                             */}
      {/* ================================================== */}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

        <div>

          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">

            Historical Quality Monitoring

          </p>

          <h1 className="mt-2 text-3xl font-bold">

            Execution History

          </h1>

          <p className="mt-2 text-slate-500">

            Track test campaigns, AI quality and performance over time.

          </p>

        </div>


        {/* ACTION BUTTONS */}

        <div className="flex flex-wrap items-center gap-3">


          {/* EXPORT CSV */}

          <button
            data-testid="export-history-csv"

            onClick={() =>
              handleExport(
                () => exportCampaignsCSV(filteredCampaigns),
                `CSV download initiated for ${filteredCampaigns.length} campaigns.`
              )
            }

            disabled={
              loading || filteredCampaigns.length === 0
            }

            className="
              flex items-center gap-2
              rounded-xl bg-emerald-600
              px-5 py-3 font-semibold
              text-white shadow-sm
              transition-all
              hover:bg-emerald-700
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >

            <FileSpreadsheet size={18} />

            Export CSV

          </button>


          {/* EXPORT JSON */}

          <button
            data-testid="export-history-json"

            onClick={() =>
              handleExport(
                () =>
                  exportCampaignsJSON(
                    filteredCampaigns,
                    statistics
                  ),
                `JSON download initiated for ${filteredCampaigns.length} campaigns.`
              )
            }

            disabled={
              loading || filteredCampaigns.length === 0
            }

            className="
              flex items-center gap-2
              rounded-xl
              border border-indigo-200
              bg-white px-5 py-3
              font-semibold text-indigo-600
              shadow-sm transition-all
              hover:bg-indigo-50
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >

            <FileJson size={18} />

            Export JSON

          </button>


          {/* REFRESH DATA */}

          <button
            data-testid="refresh-history"

            onClick={() => void loadData()}

            disabled={loading}

            className="
              flex items-center gap-2
              rounded-xl bg-indigo-600
              px-5 py-3 font-semibold
              text-white shadow-sm
              transition-all
              hover:bg-indigo-700
              disabled:opacity-50
            "
          >

            <RefreshCw
              size={18}
              className={loading ? 'animate-spin' : ''}
            />

            Refresh Data

          </button>

        </div>

      </div>


      {/* ERROR MESSAGE */}

      {error && (

        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
        >

          {error}

        </div>

      )}


      {/* ================================================== */}
      {/* PROJECT BANNER                                     */}
      {/* ================================================== */}

      <div
        className="
          mb-7 flex flex-wrap
          items-center justify-between
          gap-5 rounded-2xl
          bg-gradient-to-r
          from-indigo-700
          via-violet-600
          to-purple-600
          p-8 text-white
        "
      >

        <div className="flex items-center gap-5">

          <div className="rounded-2xl bg-white/15 p-5">

            <History size={43} />

          </div>

          <div>

            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-100">

              Execution Intelligence

            </p>

            <h2 className="mt-2 text-2xl font-bold">

              FinTrust Historical Analysis

            </h2>

            <p className="mt-2 text-indigo-100">

              Functional Testing • DeepEval • AI Safety

            </p>

            <p className="mt-2 flex items-center gap-2 text-sm text-indigo-100">

              <Database size={15} />

              SQLite execution archive

            </p>

          </div>

        </div>

        <div className="rounded-xl bg-white/15 p-5">

          <p className="text-sm text-indigo-100">

            Latest Execution

          </p>

          <p className="mt-2 font-semibold">

            {campaigns.length > 0
              ? formatDate(campaigns[0].execution_date)
              : 'N/A'}

          </p>

        </div>

      </div>


      {/* ================================================== */}
      {/* KPI CARDS                                          */}
      {/* ================================================== */}

      <div
        data-testid="history-statistics"
        className="mb-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3"
      >

        <StatCard
          title="Total Campaigns"
          value={statistics?.total_campaigns ?? 'N/A'}
          description="Archived execution campaigns"
          icon={Database}
          iconStyle="bg-indigo-100 text-indigo-600"
        />

        <StatCard
          title="Total Test Executions"
          value={statistics?.total_tests ?? 'N/A'}
          description="Historical test executions"
          icon={ClipboardList}
          iconStyle="bg-blue-100 text-blue-600"
        />

        <StatCard
          title="Passed Tests"
          value={statistics?.total_passed ?? 'N/A'}
          description="Successful test executions"
          icon={CheckCircle2}
          iconStyle="bg-emerald-100 text-emerald-600"
        />

        <StatCard
          title="Failed Tests"
          value={statistics?.total_failed ?? 'N/A'}
          description="Tests requiring investigation"
          icon={XCircle}
          iconStyle="bg-red-100 text-red-600"
        />

        <StatCard
          title="Technical Errors"
          value={statistics?.total_errors ?? 'N/A'}
          description="API and execution errors"
          icon={AlertTriangle}
          iconStyle="bg-amber-100 text-amber-600"
        />

        <StatCard
          title="Manual Review"
          value={statistics?.total_review ?? 'N/A'}
          description="Tests requiring human assessment"
          icon={Eye}
          iconStyle="bg-purple-100 text-purple-600"
        />

      </div>


      {/* ================================================== */}
      {/* TREND FILTER                                       */}
      {/* ================================================== */}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <div>

          <h2 className="flex items-center gap-2 text-lg font-semibold">

            <TrendingUp
              size={22}
              className="text-indigo-600"
            />

            Performance Trend Analysis

          </h2>

          <p className="mt-2 text-sm text-slate-500">

            Select a campaign type to analyze its historical performance.

          </p>

        </div>

        <select
          data-testid="history-trend-filter"

          aria-label="Trend campaign type"

          value={trendType}

          onChange={(event) => {

            setTrends([])

            setTrendType(
              event.target.value as CampaignType
            )

          }}

          className="rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-indigo-500"
        >

          <option value="FUNCTIONAL">

            Functional Testing

          </option>

          <option value="DEEPEVAL">

            DeepEval

          </option>

          <option value="AI_SAFETY">

            AI Safety

          </option>

        </select>

      </div>


      {trends.length === 1 && (

        <div className="mb-6 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-700">

          One campaign is available. Complete another comparable
          campaign to observe performance changes.

        </div>

      )}


      {/* ================================================== */}
      {/* PERFORMANCE CHARTS                                 */}
      {/* ================================================== */}

      <div className="mb-7 grid gap-6 xl:grid-cols-2">


        {/* PASS RATE EVOLUTION */}

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h3 className="flex items-center gap-2 text-lg font-semibold">

            <TrendingUp
              size={21}
              className="text-indigo-600"
            />

            Pass Rate Evolution

          </h3>

          <p className="mb-6 mt-2 text-sm text-slate-500">

            Historical success rate for {CAMPAIGN_LABELS[trendType]} campaigns

          </p>

          {trendChartData.some(
            (item) => item.passRate != null
          ) ? (

            <ResponsiveContainer width="100%" height={290}>

              <LineChart data={trendChartData}>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />

                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11 }}
                  minTickGap={35}
                />

                <YAxis
                  domain={[0, 100]}
                  unit="%"
                  tick={{ fontSize: 12 }}
                />

                <Tooltip />

                <Legend />

                <Line
                  type="monotone"
                  dataKey="passRate"
                  name="Pass Rate (%)"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  dot={{ r: 5 }}
                  activeDot={{ r: 7 }}
                  connectNulls={false}
                />

              </LineChart>

            </ResponsiveContainer>

          ) : (

            <EmptyChart />

          )}

        </div>


        {/* RESPONSE TIME EVOLUTION */}

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h3 className="flex items-center gap-2 text-lg font-semibold">

            <Clock3
              size={21}
              className="text-amber-500"
            />

            Response Time Evolution

          </h3>

          <p className="mb-6 mt-2 text-sm text-slate-500">

            Average chatbot response time per campaign

          </p>

          {trendChartData.some(
            (item) => item.responseTime != null
          ) ? (

            <ResponsiveContainer width="100%" height={290}>

              <AreaChart data={trendChartData}>

                <defs>

                  <linearGradient
                    id="responseTimeGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >

                    <stop
                      offset="5%"
                      stopColor="#f59e0b"
                      stopOpacity={0.3}
                    />

                    <stop
                      offset="95%"
                      stopColor="#f59e0b"
                      stopOpacity={0}
                    />

                  </linearGradient>

                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />

                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11 }}
                  minTickGap={35}
                />

                <YAxis unit="s" />

                <Tooltip />

                <Legend />

                <Area
                  type="monotone"
                  dataKey="responseTime"
                  name="Response Time (s)"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  fill="url(#responseTimeGradient)"
                  dot={{ r: 5 }}
                  connectNulls={false}
                />

              </AreaChart>

            </ResponsiveContainer>

          ) : (

            <EmptyChart />

          )}

        </div>


        {/* DEEPEVAL QUALITY EVOLUTION */}

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h3 className="flex items-center gap-2 text-lg font-semibold">

            <BrainCircuit
              size={21}
              className="text-purple-600"
            />

            DeepEval Quality Evolution

          </h3>

          <p className="mb-6 mt-2 text-sm text-slate-500">

            Answer relevancy and faithfulness across DeepEval campaigns

          </p>

          {deepEvalChartData.some(
            (item) =>
              item.relevancy != null ||
              item.faithfulness != null
          ) ? (

            <ResponsiveContainer width="100%" height={290}>

              <LineChart data={deepEvalChartData}>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />

                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11 }}
                  minTickGap={35}
                />

                <YAxis
                  domain={[0, 100]}
                  unit="%"
                />

                <Tooltip />

                <Legend />

                <Line
                  type="monotone"
                  dataKey="relevancy"
                  name="Answer Relevancy (%)"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  dot={{ r: 7 }}
                  connectNulls={false}
                />

                <Line
                  type="monotone"
                  dataKey="faithfulness"
                  name="Faithfulness (%)"
                  stroke="#10b981"
                  strokeWidth={3}
                  strokeDasharray="6 3"
                  dot={{ r: 4 }}
                  connectNulls={false}
                />

              </LineChart>

            </ResponsiveContainer>

          ) : (

            <EmptyChart />

          )}

          {deepEvalTrends.length === 1 && (

            <p className="mt-3 text-center text-xs text-slate-500">

              Only one DeepEval campaign is available.

            </p>

          )}

        </div>


        {/* CAMPAIGN DISTRIBUTION */}

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h3 className="flex items-center gap-2 text-lg font-semibold">

            <BarChart3
              size={21}
              className="text-emerald-600"
            />

            Campaign Distribution

          </h3>

          <p className="mb-6 mt-2 text-sm text-slate-500">

            Distribution of archived campaigns by type

          </p>

          {distributionData.length > 0 ? (

            <>

              <div className="relative">

                <ResponsiveContainer
                  width="100%"
                  height={260}
                >

                  <PieChart>

                    <Pie
                      data={distributionData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={75}
                      outerRadius={106}
                      paddingAngle={3}
                    >

                      {distributionData.map((item) => (

                        <Cell
                          key={item.name}
                          fill={item.color}
                        />

                      ))}

                    </Pie>

                    <Tooltip />

                  </PieChart>

                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                  <p className="text-3xl font-bold">

                    {statistics?.total_campaigns}

                  </p>

                  <p className="mt-1 text-sm text-slate-500">

                    Campaigns

                  </p>

                </div>

              </div>

              <div className="flex flex-wrap justify-center gap-5">

                {distributionData.map((item) => (

                  <div
                    key={item.name}
                    className="flex items-center gap-2 text-sm text-slate-600"
                  >

                    <span
                      className="h-3 w-3 rounded-full"
                      style={{
                        backgroundColor: item.color,
                      }}
                    />

                    {item.name} ({item.value})

                  </div>

                ))}

              </div>

            </>

          ) : (

            <EmptyChart />

          )}

        </div>

      </div>


      {/* ================================================== */}
      {/* CAMPAIGN REPOSITORY                                */}
      {/* ================================================== */}

      <section
        data-testid="campaign-history"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >

        <div className="p-6">

          <h2 className="flex items-center gap-2 text-lg font-semibold">

            <History
              size={22}
              className="text-indigo-600"
            />

            Campaign History

          </h2>

          <p className="mt-2 text-sm text-slate-500">

            Search, investigate and export previous test executions.

          </p>


          {/* FILTERS */}

          <div className="mt-6 flex flex-wrap gap-3">

            <div className="relative min-w-52 flex-1">

              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                data-testid="history-search"

                type="text"

                value={search}

                onChange={(event) =>
                  setSearch(event.target.value)
                }

                placeholder="Search by campaign ID or type..."

                className="
                  w-full rounded-xl
                  border border-slate-200
                  bg-slate-50 py-3
                  pl-11 pr-4 outline-none
                  focus:border-indigo-500
                "
              />

            </div>

            <select
              data-testid="history-campaign-filter"

              aria-label="Filter campaigns"

              value={campaignFilter}

              onChange={(event) =>
                setCampaignFilter(
                  event.target.value as CampaignType | 'ALL'
                )
              }

              className="rounded-xl border border-slate-200 px-4 py-3"
            >

              <option value="ALL">

                All Campaigns

              </option>

              <option value="FUNCTIONAL">

                Functional

              </option>

              <option value="DEEPEVAL">

                DeepEval

              </option>

              <option value="AI_SAFETY">

                AI Safety

              </option>

            </select>

            <button
              data-testid="history-reset-filters"

              onClick={() => {

                setSearch('')

                setCampaignFilter('ALL')

              }}

              className="rounded-xl border border-slate-200 px-5 py-3 font-medium hover:bg-slate-50"
            >

              Reset Filters

            </button>

          </div>


          {/* EXPORT INFORMATION */}

          <div className="mt-4 flex items-center gap-2 text-sm text-indigo-600">

            <Download size={16} />

            {filteredCampaigns.length} campaign(s) available for export

          </div>

        </div>


        {/* TABLE */}

        <div className="overflow-x-auto">

          <table
            data-testid="history-table"
            className="w-full whitespace-nowrap text-left text-sm"
          >

            <thead className="bg-slate-50 text-xs uppercase text-slate-500">

              <tr>

                <th className="px-5 py-4">Campaign ID</th>

                <th className="px-5 py-4">Type</th>

                <th className="px-5 py-4">Execution Date</th>

                <th className="px-5 py-4">Tests</th>

                <th className="px-5 py-4">Passed</th>

                <th className="px-5 py-4">Failed</th>

                <th className="px-5 py-4">Errors</th>

                <th className="px-5 py-4">Review</th>

                <th className="px-5 py-4">Skipped</th>

                <th className="px-5 py-4">Pass Rate</th>

                <th className="px-5 py-4">Avg. Time</th>

                <th className="px-5 py-4">Details</th>

              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">

              {filteredCampaigns.map((campaign) => (

                <tr
                  key={campaign.campaign_id}

                  data-testid={`campaign-row-${campaign.campaign_id}`}

                  className="transition hover:bg-indigo-50/40"
                >

                  <td className="px-5 py-5 font-medium text-indigo-600">

                    {campaign.campaign_id}

                  </td>

                  <td className="px-5 py-5">

                    <span
                      className={`
                        rounded-full px-3 py-1
                        text-xs font-semibold
                        ${getCampaignStyle(campaign.campaign_type)}
                      `}
                    >

                      {CAMPAIGN_LABELS[campaign.campaign_type]}

                    </span>

                  </td>

                  <td className="px-5 py-5 text-slate-600">

                    {formatDate(campaign.execution_date)}

                  </td>

                  <td className="px-5 py-5 font-semibold">

                    {campaign.total_tests}

                  </td>

                  <td className="px-5 py-5 font-semibold text-emerald-600">

                    {campaign.passed}

                  </td>

                  <td className="px-5 py-5 font-semibold text-red-600">

                    {campaign.failed}

                  </td>

                  <td className="px-5 py-5 font-semibold text-amber-600">

                    {campaign.errors}

                  </td>

                  <td className="px-5 py-5 font-semibold text-purple-600">

                    {campaign.review}

                  </td>

                  <td className="px-5 py-5 text-slate-500">

                    {campaign.skipped}

                  </td>

                  <td className="px-5 py-5 font-semibold">

                    {formatPercentage(campaign.pass_rate)}

                  </td>

                  <td className="px-5 py-5 text-slate-600">

                    {formatSeconds(campaign.average_response_time)}

                  </td>

                  <td className="px-5 py-5">

                    <button
                      data-testid={`view-campaign-${campaign.campaign_id}`}

                      onClick={() =>
                        void openCampaign(campaign.campaign_id)
                      }

                      className="
                        flex items-center gap-2
                        rounded-lg bg-indigo-50
                        px-3 py-2 font-medium
                        text-indigo-600
                        hover:bg-indigo-100
                      "
                    >

                      <Eye size={16} />

                      View Details

                    </button>

                  </td>

                </tr>

              ))}


              {/* EMPTY RESULTS */}

              {filteredCampaigns.length === 0 && (

                <tr>

                  <td
                    data-testid="history-empty-state"
                    colSpan={12}
                    className="p-12 text-center text-slate-500"
                  >

                    No campaigns found.

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>


        {/* TABLE FOOTER */}

        <div className="bg-slate-50 px-6 py-4 text-sm text-slate-500">

          Showing {filteredCampaigns.length} of {campaigns.length}
          {' '}loaded campaigns

          {(statistics?.total_campaigns ?? 0) > campaigns.length && (

            <span>

              {' '}• Latest 500 campaigns only

            </span>

          )}

        </div>

      </section>


      {/* ================================================== */}
      {/* CAMPAIGN DETAILS MODAL                             */}
      {/* ================================================== */}

      {(selectedCampaign || detailsLoading || detailsError) && (

        <div
          className="
            fixed inset-0 z-50
            flex items-center justify-center
            bg-slate-950/50
            p-4 backdrop-blur-sm
          "

          onClick={closeCampaign}
        >

          <div
            role="dialog"

            aria-modal="true"

            aria-label="Campaign details"

            data-testid="campaign-details-modal"

            onClick={(event) => event.stopPropagation()}

            className="
              max-h-[90vh] w-full max-w-4xl
              overflow-y-auto rounded-2xl
              bg-white shadow-2xl
            "
          >


            {/* MODAL HEADER */}

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-6">

              <div>

                <h2 className="flex items-center gap-2 text-xl font-bold">

                  <ShieldCheck
                    size={23}
                    className="text-indigo-600"
                  />

                  Campaign Details

                </h2>

                <p className="mt-2 break-all text-sm text-slate-500">

                  {selectedCampaign?.campaign_id}

                </p>

              </div>

              <button
                data-testid="close-campaign-details"

                aria-label="Close campaign details"

                onClick={closeCampaign}

                className="rounded-lg p-2 hover:bg-slate-100"
              >

                <X size={23} />

              </button>

            </div>


            {/* MODAL LOADING */}

            {detailsLoading && (

              <div className="flex justify-center p-12">

                <Loader2
                  size={35}
                  className="animate-spin text-indigo-600"
                />

              </div>

            )}


            {/* MODAL ERROR */}

            {detailsError && (

              <div
                role="alert"
                className="m-6 rounded-xl bg-red-50 p-5 text-red-700"
              >

                {detailsError}

              </div>

            )}


            {/* CAMPAIGN CONTENT */}

            {selectedCampaign && (

              <div className="p-6">


                {/* DOWNLOAD INDIVIDUAL REPORT */}

                <div className="mb-5 flex justify-end">

                  <button
                    data-testid="download-campaign-report"

                    onClick={() =>
                      handleExport(
                        () =>
                          exportCampaignDetails(
                            selectedCampaign
                          ),
                        'Campaign report download initiated.'
                      )
                    }

                    className="
                      flex items-center gap-2
                      rounded-xl
                      bg-emerald-600
                      px-5 py-3
                      text-sm font-semibold
                      text-white shadow-sm
                      transition-all
                      hover:bg-emerald-700
                    "
                  >

                    <Download size={18} />

                    Download Report

                  </button>

                </div>


                {/* CAMPAIGN INFORMATION */}

                <div className="mb-6 rounded-xl bg-indigo-50 p-5">

                  <h3 className="font-bold text-indigo-700">

                    {CAMPAIGN_LABELS[
                      selectedCampaign.campaign_type
                    ]}

                  </h3>

                  <div className="mt-3 flex flex-wrap gap-5 text-sm text-indigo-700">

                    <span className="flex items-center gap-2">

                      <CalendarDays size={17} />

                      {formatDate(
                        selectedCampaign.execution_date
                      )}

                    </span>

                    <span className="flex items-center gap-2">

                      <ClipboardList size={17} />

                      {selectedCampaign.report.results.length}
                      {' '}Tests

                    </span>

                  </div>

                </div>


                {/* INDIVIDUAL TEST RESULTS */}

                <div className="space-y-5">

                  {selectedCampaign.report.results.map(
                    (result, index) => (

                      <TestResultDetails
                        key={`${result.id}-${index}`}
                        result={result}
                      />

                    )
                  )}

                  {selectedCampaign.report.results.length === 0 && (

                    <p className="p-6 text-center text-slate-500">

                      No archived test results available.

                    </p>

                  )}

                </div>

              </div>

            )}

          </div>

        </div>

      )}

    </main>

  )

}