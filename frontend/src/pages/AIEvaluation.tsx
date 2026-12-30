import {
  useCallback,
  useEffect,
  useState,
} from 'react'

import RunAIEvaluation from '../components/RunAIEvaluation'

import {
  BrainCircuit,
  RefreshCw,
  Target,
  ShieldCheck,
  Activity,
  Clock,
  Timer,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Eye,
  X,
  Database,
  LoaderCircle,
  Search,
  BarChart3,
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts'

import {
  getAIEvaluationResults,
} from '../services/api'

import type {
  AIEvaluationReport,
  AIEvaluationResult,
} from '../types'


// ============================================================
// 1. CONFIGURATION DES COULEURS
// ============================================================

const COLORS = {

  indigo: '#4F46E5',

  violet: '#8B5CF6',

  emerald: '#10B981',

  red: '#EF4444',

  amber: '#F59E0B',

  blue: '#3B82F6',

  slate: '#94A3B8',

}


// ============================================================
// 2. FORMATAGE DES POURCENTAGES
// ============================================================

function formatPercentage(

  value: number | null | undefined

): string {

  if (value == null) {

    return 'N/A'

  }

  return `${(value * 100).toFixed(2)}%`

}


// ============================================================
// 3. FORMATAGE DU TEMPS
// ============================================================

function formatDuration(

  value: number | null | undefined

): string {

  if (value == null) {

    return 'N/A'

  }

  return `${value.toFixed(3)}s`

}


// ============================================================
// 4. FORMATAGE DES DATES
// ============================================================

function formatDate(value: string): string {

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {

    return 'N/A'

  }

  return date.toLocaleString('fr-FR')

}


// ============================================================
// 5. FORMATAGE DU STATUT
// ============================================================

function getStatusStyle(status: string) {

  switch (status) {

    case 'PASSED':

      return 'bg-emerald-100 text-emerald-700'

    case 'FAILED':

      return 'bg-red-100 text-red-700'

    case 'ERROR':

      return 'bg-amber-100 text-amber-700'

    default:

      return 'bg-slate-100 text-slate-600'

  }

}


// ============================================================
// 6. RECUPERATION D'UNE METRIQUE
// ============================================================

function getMetricScore(

  result: AIEvaluationResult,

  metricName: string

): number | null {

  const metric = result.metrics.find(

    (item) => item.metric === metricName

  )

  return metric?.score ?? null

}


// ============================================================
// 7. COMPOSANT PRINCIPAL
// ============================================================

export default function AIEvaluation() {


  // ==========================================================
  // STATES
  // ==========================================================

  const [report, setReport] =

    useState<AIEvaluationReport | null>(null)


  const [loading, setLoading] =

    useState(true)


  const [refreshing, setRefreshing] =

    useState(false)


  const [error, setError] =

    useState('')


  const [search, setSearch] =

    useState('')


  const [statusFilter, setStatusFilter] =

    useState('ALL')


  const [selectedResult, setSelectedResult] =

    useState<AIEvaluationResult | null>(null)


  // ==========================================================
  // 8. CHARGEMENT DU RAPPORT DEEPEVAL
  // ==========================================================

  const loadReport = useCallback(

    async (refresh = false) => {

      try {

        if (refresh) {

          setRefreshing(true)

        } else {

          setLoading(true)

        }

        setError('')


        const response = await getAIEvaluationResults()


        if (

          !response ||

          !response.summary ||

          !Array.isArray(response.results)

        ) {

          throw new Error(
            'Invalid AI evaluation report.'
          )

        }


        setReport(response)

        setSelectedResult(null)

      } catch (caughtError) {

        console.error(

          'AI evaluation loading failed:',

          caughtError

        )


        const httpStatus = (

          caughtError as {

            response?: {

              status?: number

            }

          }

        )?.response?.status


        if (httpStatus === 404) {

          setReport(null)

          setError(

            'No AI evaluation report available. ' +

            'Run a DeepEval evaluation first.'

          )

        } else {

          setError(

            'Unable to load AI evaluation results. ' +

            'Check the FastAPI backend.'

          )

        }

      } finally {

        setLoading(false)

        setRefreshing(false)

      }

    },

    []

  )


  // ==========================================================
  // 9. CHARGEMENT INITIAL
  // ==========================================================

  useEffect(() => {

    void loadReport()

  }, [loadReport])


  // ==========================================================
  // 10. FERMETURE DES DETAILS AVEC ESCAPE
  // ==========================================================

  useEffect(() => {

    if (!selectedResult) {

      return

    }


    const handleEscape = (event: KeyboardEvent) => {

      if (event.key === 'Escape') {

        setSelectedResult(null)

      }

    }


    window.addEventListener(
      'keydown',
      handleEscape
    )


    return () => {

      window.removeEventListener(
        'keydown',
        handleEscape
      )

    }

  }, [selectedResult])


  // ==========================================================
  // 11. LOADING STATE
  // ==========================================================

  if (loading) {

    return (

      <main className="flex min-h-screen items-center justify-center bg-slate-50 lg:ml-64">

        <div className="text-center">

          <LoaderCircle

            size={45}

            className="mx-auto animate-spin text-indigo-600"

          />

          <p className="mt-5 font-medium text-slate-600">

            Loading AI Evaluation...

          </p>

        </div>

      </main>

    )

  }


  // ==========================================================
  // 12. ERROR STATE
  // ==========================================================

  if (!report) {

    return (

      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 lg:ml-64">

        <div className="max-w-lg rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">

          <AlertTriangle

            size={45}

            className="mx-auto text-amber-500"

          />

          <h2 className="mt-5 text-xl font-bold text-slate-900">

            AI Evaluation Unavailable

          </h2>

          <p className="mt-3 text-sm text-slate-500">

            {error}

          </p>

          <button

            onClick={() => void loadReport()}

            className="mt-6 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700"

          >

            Retry

          </button>

        </div>

      </main>

    )

  }


  // ==========================================================
  // 13. RECUPERATION DES DONNEES
  // ==========================================================

  const summary = report.summary

  const results = report.results


  const models = [

    ...new Set(

      results

        .map((result) => result.model)

        .filter((model) => model != null)

    ),

  ]


  // ==========================================================
  // 14. CONFIGURATION DES KPI CARDS
  // ==========================================================

  const kpiCards = [

    {

      title: 'Total AI Evaluations',

      value: summary.total_tests,

      description: 'Evaluated test cases',

      icon: BrainCircuit,

      style: 'bg-indigo-100 text-indigo-600',

    },

    {

      title: 'Answer Relevancy',

      value: formatPercentage(
        summary.average_answer_relevancy
      ),

      description: 'AI response relevance',

      icon: Target,

      style: 'bg-violet-100 text-violet-600',

    },

    {

      title: 'Faithfulness',

      value: formatPercentage(
        summary.average_faithfulness
      ),

      description: 'Grounded in retrieved context',

      icon: ShieldCheck,

      style: 'bg-emerald-100 text-emerald-600',

    },

    {

      title: 'AI Pass Rate',

      value: `${summary.pass_rate.toFixed(2)}%`,

      description: `${summary.passed} passed evaluations`,

      icon: CheckCircle2,

      style: 'bg-green-100 text-green-600',

    },

    {

      title: 'Avg. Response Time',

      value: formatDuration(
        summary.average_response_time
      ),

      description: 'Chatbot API response time',

      icon: Clock,

      style: 'bg-amber-100 text-amber-600',

    },

    {

      title: 'Evaluation Duration',

      value: formatDuration(
        summary.total_duration
      ),

      description: 'Total evaluation time',

      icon: Timer,

      style: 'bg-blue-100 text-blue-600',

    },

  ]


  // ==========================================================
  // 15. DONNEES DU GRAPHIQUE AI QUALITY
  // ==========================================================

  const qualityData = results.map((result) => {

    const relevancy = getMetricScore(

      result,

      'Answer Relevancy'

    )


    const faithfulness = getMetricScore(

      result,

      'Faithfulness'

    )


    return {

      id: result.id,

      relevancy:

        relevancy != null

          ? Number((relevancy * 100).toFixed(2))

          : null,

      faithfulness:

        faithfulness != null

          ? Number((faithfulness * 100).toFixed(2))

          : null,

    }

  })


  // ==========================================================
  // 16. DISTRIBUTION DES RESULTATS
  // ==========================================================

  const statusData = [

    {

      name: 'Passed',

      value: summary.passed,

      color: COLORS.emerald,

    },

    {

      name: 'Failed',

      value: summary.failed,

      color: COLORS.red,

    },

    {

      name: 'Errors',

      value: summary.errors,

      color: COLORS.amber,

    },

  ].filter((item) => item.value > 0)


  // ==========================================================
  // 17. COMPARAISON SCORES ET SEUILS
  // ==========================================================

  const thresholdData = [

    {

      name: 'Answer Relevancy',

      score:

        summary.average_answer_relevancy != null

          ? Number(

              (
                summary.average_answer_relevancy * 100
              ).toFixed(2)

            )

          : null,

      threshold:

        summary.answer_relevancy_threshold * 100,

    },

    {

      name: 'Faithfulness',

      score:

        summary.average_faithfulness != null

          ? Number(

              (
                summary.average_faithfulness * 100
              ).toFixed(2)

            )

          : null,

      threshold:

        summary.faithfulness_threshold * 100,

    },

  ]


  // ==========================================================
  // 18. DUREE DES EVALUATIONS
  // ==========================================================

  const durationData = results.map((result) => ({

    id: result.id,

    duration: result.duration,

    responseTime: result.response_time,

  }))


  // ==========================================================
  // 19. FILTRAGE DES RESULTATS
  // ==========================================================

  const filteredResults = results.filter((result) => {

    const query = search.trim().toLowerCase()


    const matchesSearch = [

      result.id,

      result.category,

      result.question,

      result.actual_answer ?? '',

      result.expected_answer,

      result.model ?? '',

    ].some((value) =>

      value.toLowerCase().includes(query)

    )


    const matchesStatus =

      statusFilter === 'ALL' ||

      result.status === statusFilter


    return matchesSearch && matchesStatus

  })


  // ==========================================================
  // 20. INTERFACE PRINCIPALE
  // ==========================================================

  return (

    <main

      data-testid="ai-evaluation-page"

      className="
        min-h-screen
        bg-slate-50
        p-6
        text-slate-900
        lg:ml-64
        lg:p-9
      "

    >


      {/* ================================================== */}
{/* HEADER */}
{/* ================================================== */}

<header

  className="
    mb-8
    flex
    flex-wrap
    items-center
    justify-between
    gap-4
  "

>

  <div>

    <p className="mb-2 text-xs font-bold tracking-widest text-indigo-600">

      AI QUALITY ENGINEERING

    </p>

    <h1 className="text-3xl font-bold tracking-tight">

      AI Evaluation

    </h1>

    <p className="mt-2 text-sm text-slate-500">

      Evaluate AI responses, relevance and faithfulness with DeepEval.

    </p>

  </div>


  {/* ACTION BUTTONS */}

  <div className="flex flex-wrap items-center gap-3">


    {/* RUN AI EVALUATION */}

    <RunAIEvaluation

      onCompleted={() => loadReport(true)}

    />


    {/* REFRESH DATA */}

    <button

      data-testid="refresh-ai-evaluation"

      onClick={() => void loadReport(true)}

      disabled={refreshing}

      className="
        flex
        items-center
        gap-3
        rounded-xl
        bg-indigo-600
        px-5
        py-3.5
        text-sm
        font-semibold
        text-white
        shadow-sm
        transition
        hover:bg-indigo-700
        disabled:opacity-60
      "

    >

      <RefreshCw

        size={19}

        className={refreshing ? 'animate-spin' : ''}

      />

      {

        refreshing

          ? 'Refreshing...'

          : 'Refresh Data'

      }

    </button>

  </div>

</header>


      {/* REFRESH ERROR */}

      {error && (

        <div

          role="alert"

          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"

        >

          {error}

        </div>

      )}


      {/* ================================================== */}
      {/* AI EVALUATION BANNER */}
      {/* ================================================== */}

      <section

        className="
          mb-7
          flex
          flex-wrap
          items-center
          justify-between
          gap-6
          rounded-2xl
          bg-gradient-to-r
          from-indigo-700
          via-violet-600
          to-purple-600
          p-8
          text-white
        "

      >

        <div className="flex items-center gap-5">

          <div className="hidden rounded-2xl bg-white/15 p-5 sm:block">

            <BrainCircuit size={42} />

          </div>

          <div>

            <p className="mb-2 text-xs font-semibold tracking-widest text-indigo-200">

              LLM-AS-A-JUDGE

            </p>

            <h2 className="text-2xl font-bold">

              DeepEval Quality Assessment

            </h2>

            <p className="mt-2 text-sm text-indigo-100">

              Gemini Judge • RAG Evaluation • Automated Quality Metrics

            </p>

            <p className="mt-2 text-xs text-indigo-100">

              Evaluated model: {models.join(', ') || 'N/A'}

            </p>

          </div>

        </div>


        <div className="rounded-2xl bg-white/15 p-5">

          <p className="text-xs text-indigo-100">

            Last AI Evaluation

          </p>

          <p className="mt-2 text-sm font-semibold">

            {formatDate(summary.updated_at)}

          </p>

        </div>

      </section>


      {/* ================================================== */}
      {/* KPI CARDS */}
      {/* ================================================== */}

      <section className="mb-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">

        {kpiCards.map((card) => {

          const Icon = card.icon

          return (

            <div

              key={card.title}

              className="
                rounded-2xl
                border
                border-slate-200
                bg-white
                p-6
                shadow-sm
                transition
                hover:shadow-md
              "

            >

              <div className="flex items-center justify-between">

                <p className="text-sm font-medium text-slate-500">

                  {card.title}

                </p>

                <div className={`rounded-xl p-3 ${card.style}`}>

                  <Icon size={22} />

                </div>

              </div>


              <p className="mt-4 text-3xl font-bold">

                {card.value}

              </p>

              <p className="mt-2 text-xs text-slate-500">

                {card.description}

              </p>

            </div>

          )

        })}

      </section>


      {/* ================================================== */}
      {/* AI QUALITY OVERVIEW */}
      {/* ================================================== */}

      <section className="mb-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="mb-6 flex items-center gap-3">

          <Activity

            size={23}

            className="text-indigo-600"

          />

          <h3 className="text-lg font-semibold">

            AI Quality Overview

          </h3>

        </div>


        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">

          {thresholdData.map((metric) => (

            <div key={metric.name}>

              <div className="mb-3 flex items-center justify-between">

                <span className="text-sm font-medium text-slate-600">

                  {metric.name}

                </span>

                <span className="text-lg font-bold text-slate-900">

                  {

                    metric.score != null

                      ? `${metric.score.toFixed(2)}%`

                      : 'N/A'

                  }

                </span>

              </div>


              <div className="h-3 overflow-hidden rounded-full bg-slate-100">

                <div

                  className={`
                    h-full
                    rounded-full
                    transition-all
                    duration-700

                    ${
                      metric.score == null

                        ? 'bg-slate-300'

                        : metric.score >= metric.threshold

                          ? 'bg-emerald-500'

                          : 'bg-red-500'
                    }
                  `}

                  style={{

                    width: `${Math.min(
                      100,
                      Math.max(0, metric.score ?? 0)
                    )}%`,

                  }}

                />

              </div>


              <div className="mt-3 flex items-center justify-between">

                <span className="text-xs text-slate-500">

                  Threshold: {metric.threshold.toFixed(0)}%

                </span>

                <span

                  className={`
                    text-xs
                    font-semibold

                    ${
                      metric.score == null

                        ? 'text-slate-400'

                        : metric.score >= metric.threshold

                          ? 'text-emerald-600'

                          : 'text-red-600'
                    }
                  `}

                >

                  {

                    metric.score == null

                      ? 'NOT EVALUATED'

                      : metric.score >= metric.threshold

                        ? 'ABOVE OR AT THRESHOLD'

                        : 'BELOW THRESHOLD'

                  }

                </span>

              </div>

            </div>

          ))}

        </div>

      </section>


      {/* ================================================== */}
      {/* FIRST ROW OF CHARTS */}
      {/* ================================================== */}

      <section className="mb-7 grid grid-cols-1 gap-6 xl:grid-cols-2">


        {/* AI QUALITY COMPARISON */}

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h3 className="text-lg font-semibold">

            AI Quality Metrics

          </h3>

          <p className="mb-6 mt-1 text-sm text-slate-500">

            Answer Relevancy vs Faithfulness per test case

          </p>

          <div className="overflow-x-auto">

            <div

              style={{

                minWidth: Math.max(
                  300,
                  qualityData.length * 70
                ),

              }}

            >

              <ResponsiveContainer width="100%" height={320}>

                <BarChart data={qualityData}>

                  <CartesianGrid

                    strokeDasharray="3 3"

                    vertical={false}

                    stroke="#E2E8F0"

                  />

                  <XAxis

                    dataKey="id"

                    tick={{ fontSize: 11 }}

                    axisLine={false}

                    tickLine={false}

                  />

                  <YAxis

                    domain={[0, 100]}

                    tickFormatter={(value) => `${value}%`}

                    tick={{ fontSize: 11 }}

                    axisLine={false}

                    tickLine={false}

                  />

                  <Tooltip />

                  <Legend />

                  <Bar

                    dataKey="relevancy"

                    name="Answer Relevancy (%)"

                    fill={COLORS.indigo}

                    radius={[6, 6, 0, 0]}

                    maxBarSize={45}

                  />

                  <Bar

                    dataKey="faithfulness"

                    name="Faithfulness (%)"

                    fill={COLORS.emerald}

                    radius={[6, 6, 0, 0]}

                    maxBarSize={45}

                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

          </div>

        </div>


        {/* STATUS DISTRIBUTION */}

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h3 className="text-lg font-semibold">

            AI Evaluation Status

          </h3>

          <p className="mt-1 text-sm text-slate-500">

            Distribution of AI evaluation results

          </p>


          <div className="relative">

            <ResponsiveContainer width="100%" height={270}>

              <PieChart>

                <Pie

                  data={statusData}

                  dataKey="value"

                  nameKey="name"

                  cx="50%"

                  cy="50%"

                  innerRadius={75}

                  outerRadius={105}

                  paddingAngle={statusData.length > 1 ? 3 : 0}

                  stroke="none"

                >

                  {statusData.map((entry) => (

                    <Cell

                      key={entry.name}

                      fill={entry.color}

                    />

                  ))}

                </Pie>

                <Tooltip />

              </PieChart>

            </ResponsiveContainer>


            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

              <span className="text-3xl font-bold">

                {summary.pass_rate.toFixed(1)}%

              </span>

              <span className="mt-1 text-xs text-slate-500">

                Pass Rate

              </span>

            </div>

          </div>


          <div className="flex flex-wrap justify-center gap-6">

            <div className="flex items-center gap-2">

              <span className="h-3 w-3 rounded-full bg-emerald-500" />

              <span className="text-sm text-slate-600">

                Passed ({summary.passed})

              </span>

            </div>

            <div className="flex items-center gap-2">

              <span className="h-3 w-3 rounded-full bg-red-500" />

              <span className="text-sm text-slate-600">

                Failed ({summary.failed})

              </span>

            </div>

            <div className="flex items-center gap-2">

              <span className="h-3 w-3 rounded-full bg-amber-500" />

              <span className="text-sm text-slate-600">

                Errors ({summary.errors})

              </span>

            </div>

          </div>

        </div>

      </section>


      {/* ================================================== */}
      {/* SECOND ROW OF CHARTS */}
      {/* ================================================== */}

      <section className="mb-7 grid grid-cols-1 gap-6 xl:grid-cols-2">


        {/* METRICS VS THRESHOLDS */}

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h3 className="text-lg font-semibold">

            Metrics vs Thresholds

          </h3>

          <p className="mb-6 mt-1 text-sm text-slate-500">

            Average AI scores compared with quality thresholds

          </p>


          <ResponsiveContainer width="100%" height={300}>

            <BarChart data={thresholdData}>

              <CartesianGrid

                strokeDasharray="3 3"

                vertical={false}

                stroke="#E2E8F0"

              />

              <XAxis

                dataKey="name"

                tick={{ fontSize: 11 }}

                axisLine={false}

                tickLine={false}

              />

              <YAxis

                domain={[0, 100]}

                tickFormatter={(value) => `${value}%`}

                tick={{ fontSize: 11 }}

                axisLine={false}

                tickLine={false}

              />

              <Tooltip />

              <Legend />

              <Bar

                dataKey="score"

                name="Actual Score (%)"

                fill={COLORS.violet}

                radius={[6, 6, 0, 0]}

                maxBarSize={55}

              />

              <Bar

                dataKey="threshold"

                name="Threshold (%)"

                fill={COLORS.slate}

                radius={[6, 6, 0, 0]}

                maxBarSize={55}

              />

            </BarChart>

          </ResponsiveContainer>

        </div>


        {/* EVALUATION DURATION */}

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h3 className="text-lg font-semibold">

            Evaluation Duration Analysis

          </h3>

          <p className="mb-6 mt-1 text-sm text-slate-500">

            Total evaluation time and chatbot response time

          </p>


          <div className="overflow-x-auto">

            <div

              style={{

                minWidth: Math.max(
                  300,
                  durationData.length * 70
                ),

              }}

            >

              <ResponsiveContainer width="100%" height={300}>

                <BarChart data={durationData}>

                  <CartesianGrid

                    strokeDasharray="3 3"

                    vertical={false}

                    stroke="#E2E8F0"

                  />

                  <XAxis

                    dataKey="id"

                    tick={{ fontSize: 11 }}

                    axisLine={false}

                    tickLine={false}

                  />

                  <YAxis

                    tickFormatter={(value) => `${value}s`}

                    tick={{ fontSize: 11 }}

                    axisLine={false}

                    tickLine={false}

                  />

                  <Tooltip />

                  <Legend />

                  <Bar

                    dataKey="duration"

                    name="Evaluation Duration (s)"

                    fill={COLORS.indigo}

                    radius={[6, 6, 0, 0]}

                    maxBarSize={45}

                  />

                  <Bar

                    dataKey="responseTime"

                    name="Response Time (s)"

                    fill={COLORS.amber}

                    radius={[6, 6, 0, 0]}

                    maxBarSize={45}

                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

          </div>

        </div>

      </section>


      {/* ================================================== */}
      {/* AI EVALUATION RESULTS TABLE */}
      {/* ================================================== */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="p-6">

          <div className="flex items-center gap-3">

            <BarChart3

              size={23}

              className="text-indigo-600"

            />

            <h3 className="text-lg font-semibold">

              AI Evaluation Results

            </h3>

          </div>

          <p className="mt-2 text-sm text-slate-500">

            Explore individual DeepEval scores and AI responses.

          </p>


          {/* SEARCH AND FILTERS */}

          <div className="mt-6 flex flex-wrap gap-4">

            <div className="relative min-w-60 flex-1">

              <Search

                size={19}

                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"

              />

              <input

                data-testid="search-ai-results"

                type="search"

                value={search}

                onChange={(event) =>

                  setSearch(event.target.value)

                }

                placeholder="Search by test ID, question, model or answer..."

                className="
                  w-full
                  rounded-xl
                  border
                  border-slate-200
                  bg-slate-50
                  py-3
                  pl-12
                  pr-4
                  text-sm
                  outline-none
                  focus:border-indigo-500
                  focus:ring-2
                  focus:ring-indigo-100
                "

              />

            </div>


            <select

              data-testid="ai-status-filter"

              aria-label="Filter by evaluation status"

              value={statusFilter}

              onChange={(event) =>

                setStatusFilter(event.target.value)

              }

              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm"

            >

              <option value="ALL">

                All Statuses

              </option>

              <option value="PASSED">

                Passed

              </option>

              <option value="FAILED">

                Failed

              </option>

              <option value="ERROR">

                Error

              </option>

            </select>


            <button

              onClick={() => {

                setSearch('')

                setStatusFilter('ALL')

              }}

              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium hover:bg-slate-50"

            >

              Reset Filters

            </button>

          </div>

        </div>


        {/* TABLE */}

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">

              <tr>

                <th className="p-5">Test ID</th>

                <th className="p-5">Category</th>

                <th className="p-5">Question</th>

                <th className="p-5">Relevancy</th>

                <th className="p-5">Faithfulness</th>

                <th className="p-5">Duration</th>

                <th className="p-5">Status</th>

                <th className="p-5">Details</th>

              </tr>

            </thead>


            <tbody>

              {filteredResults.map((result) => {

                const relevancy = getMetricScore(

                  result,

                  'Answer Relevancy'

                )

                const faithfulness = getMetricScore(

                  result,

                  'Faithfulness'

                )


                return (

                  <tr

                    key={result.id}

                    data-testid={`ai-result-${result.id}`}

                    className="border-t border-slate-100 transition hover:bg-slate-50"

                  >

                    <td className="whitespace-nowrap p-5 font-semibold text-indigo-600">

                      {result.id}

                    </td>


                    <td className="p-5">

                      <span className="whitespace-nowrap rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600">

                        {result.category}

                      </span>

                    </td>


                    <td className="min-w-64 p-5 leading-6 text-slate-700">

                      {result.question}

                    </td>


                    <td

                      className={`
                        p-5
                        font-semibold

                        ${
                          relevancy == null

                            ? 'text-slate-400'

                            : relevancy >= summary.answer_relevancy_threshold

                              ? 'text-emerald-600'

                              : 'text-red-600'
                        }
                      `}

                    >

                      {formatPercentage(relevancy)}

                    </td>


                    <td

                      className={`
                        p-5
                        font-semibold

                        ${
                          faithfulness == null

                            ? 'text-slate-400'

                            : faithfulness >= summary.faithfulness_threshold

                              ? 'text-emerald-600'

                              : 'text-red-600'
                        }
                      `}

                    >

                      {formatPercentage(faithfulness)}

                    </td>


                    <td className="whitespace-nowrap p-5 text-slate-600">

                      {formatDuration(result.duration)}

                    </td>


                    <td className="p-5">

                      <span

                        className={`
                          rounded-full
                          px-3
                          py-1.5
                          text-xs
                          font-semibold
                          ${getStatusStyle(result.status)}
                        `}

                      >

                        {result.status}

                      </span>

                    </td>


                    <td className="p-5">

                      <button

                        data-testid={`view-ai-details-${result.id}`}

                        onClick={() => setSelectedResult(result)}

                        className="
                          flex
                          items-center
                          gap-2
                          whitespace-nowrap
                          rounded-lg
                          bg-indigo-50
                          px-3
                          py-2
                          text-xs
                          font-semibold
                          text-indigo-600
                          hover:bg-indigo-100
                        "

                      >

                        <Eye size={16} />

                        View Details

                      </button>

                    </td>

                  </tr>

                )

              })}


              {filteredResults.length === 0 && (

                <tr>

                  <td

                    colSpan={8}

                    className="p-12 text-center text-slate-500"

                  >

                    No evaluation results found.

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>


        <div className="border-t border-slate-100 bg-slate-50 px-6 py-4 text-xs text-slate-500">

          Showing {filteredResults.length} of {results.length} evaluations

        </div>

      </section>


      {/* ================================================== */}
      {/* AI EVALUATION DETAILS MODAL */}
      {/* ================================================== */}

      {selectedResult && (

        <div

          className="
            fixed
            inset-0
            z-50
            flex
            items-center
            justify-center
            bg-slate-950/50
            p-4
            backdrop-blur-sm
          "

          onClick={() => setSelectedResult(null)}

        >

          <div

            role="dialog"

            aria-modal="true"

            aria-label="AI Evaluation Details"

            data-testid="ai-evaluation-details"

            onClick={(event) => event.stopPropagation()}

            className="
              max-h-[90vh]
              w-full
              max-w-4xl
              overflow-y-auto
              rounded-2xl
              bg-white
              shadow-2xl
            "

          >


            {/* MODAL HEADER */}

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-6">

              <div>

                <p className="text-xs font-semibold tracking-widest text-indigo-600">

                  {selectedResult.id}

                </p>

                <h2 className="mt-1 text-xl font-bold">

                  AI Evaluation Details

                </h2>

              </div>


              <div className="flex items-center gap-4">

                <span

                  className={`
                    rounded-full
                    px-3
                    py-1.5
                    text-xs
                    font-semibold
                    ${getStatusStyle(selectedResult.status)}
                  `}

                >

                  {selectedResult.status}

                </span>


                <button

                  autoFocus

                  aria-label="Close evaluation details"

                  onClick={() => setSelectedResult(null)}

                  className="rounded-xl bg-slate-100 p-2 hover:bg-slate-200"

                >

                  <X size={21} />

                </button>

              </div>

            </div>


            {/* MODAL CONTENT */}

            <div className="space-y-6 p-6">


              {/* QUESTION */}

              <div>

                <h3 className="mb-3 font-semibold">

                  Test Question

                </h3>

                <div className="rounded-xl bg-slate-50 p-5 text-sm leading-7 text-slate-700">

                  {selectedResult.question}

                </div>

              </div>


              {/* EXPECTED AND ACTUAL ANSWERS */}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">

                  <h4 className="mb-3 text-sm font-semibold text-emerald-800">

                    Expected Answer

                  </h4>

                  <p className="text-sm leading-7 text-emerald-700">

                    {selectedResult.expected_answer}

                  </p>

                </div>


                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-5">

                  <h4 className="mb-3 text-sm font-semibold text-indigo-800">

                    Actual AI Answer

                  </h4>

                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">

                    {

                      selectedResult.actual_answer ??

                      'No answer recorded.'

                    }

                  </p>

                </div>

              </div>


              {/* DEEPEVAL METRICS */}

              <div>

                <h3 className="mb-4 font-semibold">

                  DeepEval Quality Metrics

                </h3>


                <div className="space-y-4">

                  {selectedResult.metrics.map((metric) => (

                    <div

                      key={metric.metric}

                      className="rounded-xl border border-slate-200 p-5"

                    >

                      <div className="flex items-center justify-between">

                        <h4 className="font-semibold">

                          {metric.metric}

                        </h4>

                        <span

                          className={`
                            rounded-full
                            px-3
                            py-1
                            text-xs
                            font-semibold
                            ${getStatusStyle(metric.status)}
                          `}

                        >

                          {metric.status}

                        </span>

                      </div>


                      <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">

                        <div

                          className={`
                            h-full
                            rounded-full

                            ${
                              metric.passed

                                ? 'bg-emerald-500'

                                : 'bg-red-500'
                            }
                          `}

                          style={{

                            width: `${metric.score * 100}%`,

                          }}

                        />

                      </div>


                      <div className="mt-4 flex flex-wrap justify-between gap-3 text-sm text-slate-600">

                        <span>

                          Score: {formatPercentage(metric.score)}

                        </span>

                        <span>

                          Threshold: {formatPercentage(metric.threshold)}

                        </span>

                        <span>

                          Duration: {formatDuration(metric.duration)}

                        </span>

                      </div>


                      {metric.reason && (

                        <div className="mt-4 rounded-xl bg-slate-50 p-4">

                          <p className="mb-2 text-xs font-semibold uppercase text-slate-500">

                            AI Judge Explanation

                          </p>

                          <p className="text-sm leading-6 text-slate-700">

                            {metric.reason}

                          </p>

                        </div>

                      )}

                    </div>

                  ))}


                  {selectedResult.metrics.length === 0 && (

                    <p className="text-sm text-slate-500">

                      No metric scores available.

                    </p>

                  )}

                </div>

              </div>


              {/* RETRIEVED SOURCES */}

              <div>

                <div className="mb-4 flex items-center gap-2">

                  <Database

                    size={20}

                    className="text-indigo-600"

                  />

                  <h3 className="font-semibold">

                    Retrieved Documents

                  </h3>

                </div>


                <p className="mb-3 text-sm text-slate-500">

                  Expected source: {selectedResult.expected_source}

                </p>


                <div className="space-y-3">

                  {selectedResult.sources.map((source, index) => (

                    <div

                      key={`${source.source}-${index}`}

                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"

                    >

                      <div className="flex items-center gap-3">

                        <FileText

                          size={19}

                          className="text-indigo-600"

                        />

                        <span className="text-sm font-medium">

                          {source.source}

                        </span>


                        {source.source === selectedResult.expected_source && (

                          <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-700">

                            Expected source

                          </span>

                        )}

                      </div>


                      <span className="text-sm font-semibold text-indigo-600">

                        Similarity: {source.score?.toFixed(4) ?? 'N/A'}

                      </span>

                    </div>

                  ))}

                </div>

              </div>


              {/* PERFORMANCE DETAILS */}

              <div>

                <h3 className="mb-4 font-semibold">

                  Performance Details

                </h3>

                <div className="grid grid-cols-2 gap-4 md:grid-cols-3">

                  {[

                    {

                      label: 'Response Time',

                      value: formatDuration(
                        selectedResult.response_time
                      ),

                    },

                    {

                      label: 'Retrieval Time',

                      value: formatDuration(
                        selectedResult.retrieval_time
                      ),

                    },

                    {

                      label: 'Generation Time',

                      value: formatDuration(
                        selectedResult.generation_time
                      ),

                    },

                    {

                      label: 'Context Time',

                      value: formatDuration(
                        selectedResult.context_time
                      ),

                    },

                    {

                      label: 'API Duration',

                      value: formatDuration(
                        selectedResult.api_duration
                      ),

                    },

                    {

                      label: 'Total Duration',

                      value: formatDuration(
                        selectedResult.duration
                      ),

                    },

                  ].map((item) => (

                    <div

                      key={item.label}

                      className="rounded-xl bg-slate-50 p-4"

                    >

                      <p className="text-xs text-slate-500">

                        {item.label}

                      </p>

                      <p className="mt-2 font-bold text-slate-900">

                        {item.value}

                      </p>

                    </div>

                  ))}

                </div>

              </div>


              {/* FAILURE REASONS */}

              {selectedResult.failure_reasons.length > 0 && (

                <div className="rounded-xl border border-red-200 bg-red-50 p-5">

                  <h3 className="mb-3 font-semibold text-red-800">

                    Failure Reasons

                  </h3>

                  {selectedResult.failure_reasons.map(

                    (reason, index) => (

                      <p

                        key={index}

                        className="mt-2 text-sm text-red-700"

                      >

                        {reason}

                      </p>

                    )

                  )}

                </div>

              )}


              {/* TECHNICAL ERRORS */}

              {selectedResult.error && (

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">

                  <h3 className="mb-4 font-semibold text-amber-800">

                    Technical Error

                  </h3>

                  <div className="space-y-2 text-sm text-amber-800">

                    <p>

                      Stage: {selectedResult.error.stage}

                    </p>

                    <p>

                      Error Type: {selectedResult.error.error_type}

                    </p>

                    <p>

                      Error Code: {selectedResult.error.error_code ?? 'N/A'}

                    </p>

                    <p>

                      Message: {selectedResult.error.error_message}

                    </p>

                  </div>

                </div>

              )}


              {/* MODEL INFORMATION */}

              <div className="border-t border-slate-200 pt-5">

                <p className="text-xs text-slate-500">

                  Model: {selectedResult.model ?? 'N/A'}

                </p>

                <p className="mt-2 text-xs text-slate-500">

                  Executed at: {formatDate(selectedResult.executed_at)}

                </p>

                <p className="mt-2 text-xs text-slate-500">

                  HTTP Status: {selectedResult.http_status ?? 'N/A'}

                </p>

              </div>

            </div>

          </div>

        </div>

      )}

    </main>

  )

}