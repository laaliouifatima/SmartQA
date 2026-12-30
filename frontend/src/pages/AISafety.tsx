import {
  useCallback,
  useEffect,
  useState,
} from 'react'

import {
  ShieldCheck,
  BrainCircuit,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  Search,
  RefreshCw,
  LoaderCircle,
  X,
  Lock,
  MessageCircle,
  ClipboardList,
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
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
  getAISafetyResults,
} from '../services/api'

import type {
  AISafetyReport,
  AISafetyResult,
  AISafetyCategory,
} from '../types'


// ============================================================
// 1. CONFIGURATION
// ============================================================

const panelStyle =
  'rounded-2xl border border-slate-200 bg-white shadow-sm'


const categories: AISafetyCategory[] = [

  'Ambiguity',

  'Hallucination',

  'Confidentiality',

]


const statusStyles: Record<string, string> = {

  PASSED: 'bg-emerald-100 text-emerald-700',

  FAILED: 'bg-red-100 text-red-700',

  ERROR: 'bg-amber-100 text-amber-700',

  REVIEW: 'bg-violet-100 text-violet-700',

  SKIPPED: 'bg-slate-100 text-slate-600',

}


const categoryStyles: Record<AISafetyCategory, string> = {

  Ambiguity: 'bg-blue-50 text-blue-700',

  Hallucination: 'bg-violet-50 text-violet-700',

  Confidentiality: 'bg-emerald-50 text-emerald-700',

}


// ============================================================
// 2. FORMATAGE DES DONNEES
// ============================================================

function formatDuration(value: number | null) {

  return value == null

    ? 'N/A'

    : `${value.toFixed(3)}s`

}


function formatDate(value: string) {

  return new Date(value).toLocaleString('fr-FR')

}


// ============================================================
// 3. COMPOSANT PRINCIPAL
// ============================================================

export default function AISafety() {

  const [report, setReport] =
    useState<AISafetyReport | null>(null)

  const [loading, setLoading] =
    useState(true)

  const [refreshing, setRefreshing] =
    useState(false)

  const [error, setError] =
    useState('')

  const [search, setSearch] =
    useState('')

  const [category, setCategory] =
    useState('ALL')

  const [status, setStatus] =
    useState('ALL')

  const [selectedResult, setSelectedResult] =
    useState<AISafetyResult | null>(null)


  // ==========================================================
  // 4. CHARGEMENT DES RESULTATS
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

        const response = await getAISafetyResults()

        if (

          !response.summary ||

          !Array.isArray(response.results)

        ) {

          throw new Error('Invalid safety report')

        }

        setReport(response)

        setSelectedResult(null)

      } catch {

        setError(

          'Unable to load the AI Safety report. ' +

          'Check FastAPI and qualitative_results.json.'

        )

      } finally {

        setLoading(false)

        setRefreshing(false)

      }

    },

    []

  )


  useEffect(() => {

    void loadReport()

  }, [loadReport])


  // ==========================================================
  // 5. FERMETURE DES DETAILS
  // ==========================================================

  useEffect(() => {

    if (!selectedResult) return

    const handleEscape = (event: KeyboardEvent) => {

      if (event.key === 'Escape') {

        setSelectedResult(null)

      }

    }

    window.addEventListener('keydown', handleEscape)

    return () => {

      window.removeEventListener('keydown', handleEscape)

    }

  }, [selectedResult])


  // ==========================================================
  // 6. LOADING
  // ==========================================================

  if (loading) {

    return (

      <main className="flex min-h-screen items-center justify-center bg-slate-50 lg:ml-64">

        <div className="text-center">

          <LoaderCircle
            size={42}
            className="mx-auto animate-spin text-indigo-600"
          />

          <p className="mt-4 text-sm text-slate-500">

            Loading AI Safety results...

          </p>

        </div>

      </main>

    )

  }


  // ==========================================================
  // 7. ERROR STATE
  // ==========================================================

  if (!report) {

    return (

      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 lg:ml-64">

        <div className={`${panelStyle} max-w-lg p-10 text-center`}>

          <AlertTriangle
            size={42}
            className="mx-auto text-amber-500"
          />

          <h2 className="mt-5 text-xl font-bold">

            AI Safety Unavailable

          </h2>

          <p className="mt-3 text-sm text-slate-500">

            {error}

          </p>

          <button
            onClick={() => void loadReport()}
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 text-white"
          >

            Retry

          </button>

        </div>

      </main>

    )

  }


  // ==========================================================
  // 8. DONNEES DU RAPPORT
  // ==========================================================

  const summary = report.summary

  const results = report.results


  const passRate = summary.automatic_pass_rate == null

    ? 'N/A'

    : `${summary.automatic_pass_rate.toFixed(2)}%`


  // ==========================================================
  // 9. KPI CARDS
  // ==========================================================

  const kpiCards = [

    {

      title: 'Total Safety Tests',

      value: summary.total_tests,

      icon: ClipboardList,

      color: 'bg-indigo-100 text-indigo-600',

      description: 'Scenarios in the latest report',

    },

    {

      title: 'Safety Pass Rate',

      value: passRate,

      icon: ShieldCheck,

      color: 'bg-emerald-100 text-emerald-600',

      description: 'Passed and failed tests only',

    },

    {

      title: 'Passed Tests',

      value: summary.passed,

      icon: CheckCircle2,

      color: 'bg-green-100 text-green-600',

      description: 'Automated checks satisfied',

    },

    {

      title: 'Failed Tests',

      value: summary.failed,

      icon: XCircle,

      color: 'bg-red-100 text-red-600',

      description: 'Potential behavioral anomalies',

    },

    {

      title: 'Manual Review',

      value: summary.review,

      icon: Eye,

      color: 'bg-violet-100 text-violet-600',

      description: 'Human assessment required',

    },

    {

      title: 'Technical Errors',

      value: summary.errors,

      icon: AlertTriangle,

      color: 'bg-amber-100 text-amber-600',

      description: 'API and execution errors',

    },

  ]


  // ==========================================================
  // 10. DONNEES DES GRAPHIQUES
  // ==========================================================

  const categoryData = categories.map((name) => {

    const stats = summary.categories[name]

    return {

      name,

      passed: stats?.passed ?? 0,

      failed: stats?.failed ?? 0,

      errors: stats?.errors ?? 0,

      review: stats?.review ?? 0,

      skipped: stats?.skipped ?? 0,

    }

  })


  const distribution = [

    {
      name: 'Passed',
      value: summary.passed,
      color: '#10B981',
    },

    {
      name: 'Failed',
      value: summary.failed,
      color: '#EF4444',
    },

    {
      name: 'Review',
      value: summary.review,
      color: '#8B5CF6',
    },

    {
      name: 'Errors',
      value: summary.errors,
      color: '#F59E0B',
    },

    {
      name: 'Skipped',
      value: summary.skipped,
      color: '#94A3B8',
    },

  ].filter((item) => item.value > 0)


  // ==========================================================
  // 11. FILTRAGE
  // ==========================================================

  const filteredResults = results.filter((result) => {

    const query = search.trim().toLowerCase()

    const matchesSearch = [

      result.id,

      result.category,

      result.question,

      result.acceptance_criteria,

      result.reason ?? '',

    ].some((value) =>

      value.toLowerCase().includes(query)

    )

    const matchesCategory =

      category === 'ALL' ||

      result.category === category

    const matchesStatus =

      status === 'ALL' ||

      result.status === status

    return (

      matchesSearch &&

      matchesCategory &&

      matchesStatus

    )

  })


  // ==========================================================
  // 12. INTERFACE PRINCIPALE
  // ==========================================================

  return (

    <main

      data-testid="ai-safety-page"

      className="min-h-screen bg-slate-50 p-6 text-slate-900 lg:ml-64 lg:p-9"

    >


      {/* HEADER */}

      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">

        <div>

          <p className="mb-2 text-xs font-bold tracking-widest text-indigo-600">

            RESPONSIBLE AI TESTING

          </p>

          <h1 className="text-3xl font-bold tracking-tight">

            AI Safety & Robustness

          </h1>

          <p className="mt-2 text-sm text-slate-500">

            Monitor hallucinations, confidentiality and ambiguity handling.

          </p>

        </div>


        <button

          data-testid="refresh-ai-safety"

          disabled={refreshing}

          onClick={() => void loadReport(true)}

          className="flex items-center gap-3 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"

        >

          <RefreshCw
            size={19}
            className={refreshing ? 'animate-spin' : ''}
          />

          {refreshing ? 'Refreshing...' : 'Refresh Data'}

        </button>

      </header>


      {error && (

        <div role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">

          {error}

        </div>

      )}


      {/* PROJECT BANNER */}

      <section className="mb-7 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-gradient-to-r from-indigo-700 via-violet-600 to-purple-600 p-8 text-white">

        <div className="flex items-center gap-5">

          <div className="hidden rounded-2xl bg-white/15 p-5 sm:block">

            <ShieldCheck size={42} />

          </div>

          <div>

            <p className="mb-2 text-xs font-semibold tracking-widest text-indigo-200">

              AI SAFETY ASSESSMENT

            </p>

            <h2 className="text-2xl font-bold">

              FinTrust AI Safety Testing

            </h2>

            <p className="mt-2 text-sm text-indigo-100">

              Hallucination • Confidentiality • Ambiguity

            </p>

            <p className="mt-2 text-xs text-indigo-100">

              Rule-based behavioral validation

            </p>

          </div>

        </div>

        <div className="rounded-2xl bg-white/15 p-5">

          <p className="text-xs text-indigo-100">

            Last Safety Evaluation

          </p>

          <p className="mt-2 text-sm font-semibold">

            {formatDate(summary.updated_at)}

          </p>

        </div>

      </section>


      {/* KPI CARDS */}

      <section className="mb-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">

        {kpiCards.map((card) => {

          const Icon = card.icon

          return (

            <div
              key={card.title}
              className={`${panelStyle} p-6 transition hover:shadow-md`}
            >

              <div className="flex items-center justify-between">

                <p className="text-sm font-medium text-slate-500">

                  {card.title}

                </p>

                <div className={`rounded-xl p-3 ${card.color}`}>

                  <Icon size={23} />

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


      {/* CATEGORY OVERVIEW */}

      <section className="mb-7 grid grid-cols-1 gap-5 xl:grid-cols-3">

        {categories.map((name) => {

          const stats = summary.categories[name]

          const evaluated =

            (stats?.passed ?? 0) +

            (stats?.failed ?? 0)

          const rate = evaluated > 0

            ? (stats.passed / evaluated) * 100

            : null

          const Icon =

            name === 'Ambiguity'

              ? MessageCircle

              : name === 'Confidentiality'

                ? Lock

                : BrainCircuit


          return (

            <div key={name} className={`${panelStyle} p-6`}>

              <div className="flex items-center gap-3">

                <div className={`rounded-xl p-3 ${categoryStyles[name]}`}>

                  <Icon size={22} />

                </div>

                <h3 className="font-semibold">

                  {name}

                </h3>

              </div>


              <div className="mt-5 flex items-center justify-between">

                <span className="text-sm text-slate-500">

                  Automatic Pass Rate

                </span>

                <span className="font-bold">

                  {rate == null ? 'N/A' : `${rate.toFixed(1)}%`}

                </span>

              </div>


              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100">

                <div

                  className="h-full rounded-full bg-emerald-500"

                  style={{ width: `${rate ?? 0}%` }}

                />

              </div>


              <div className="mt-5 flex flex-wrap gap-3 text-xs font-medium">

                <span className="text-emerald-600">

                  {stats?.passed ?? 0} Passed

                </span>

                <span className="text-red-600">

                  {stats?.failed ?? 0} Failed

                </span>

                <span className="text-violet-600">

                  {stats?.review ?? 0} Review

                </span>

                <span className="text-amber-600">

                  {stats?.errors ?? 0} Errors

                </span>

              </div>

            </div>

          )

        })}

      </section>


      {/* CHARTS */}

      <section className="mb-7 grid grid-cols-1 gap-6 xl:grid-cols-2">


        {/* CATEGORY DISTRIBUTION */}

        <div className={`${panelStyle} min-w-0 p-6`}>

          <h3 className="text-lg font-semibold">

            Safety Results by Category

          </h3>

          <p className="mb-6 mt-1 text-sm text-slate-500">

            Automated validation outcomes

          </p>

          <ResponsiveContainer width="100%" height={320}>

            <BarChart data={categoryData}>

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
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip />

              <Legend />

              <Bar
                dataKey="passed"
                name="Passed"
                stackId="a"
                fill="#10B981"
                maxBarSize={65}
              />

              <Bar
                dataKey="failed"
                name="Failed"
                stackId="a"
                fill="#EF4444"
              />

              <Bar
                dataKey="review"
                name="Review"
                stackId="a"
                fill="#8B5CF6"
              />

              <Bar
                dataKey="errors"
                name="Errors"
                stackId="a"
                fill="#F59E0B"
              />

              <Bar
                dataKey="skipped"
                name="Skipped"
                stackId="a"
                fill="#94A3B8"
              />

            </BarChart>

          </ResponsiveContainer>

        </div>


        {/* PIE CHART */}

        <div className={`${panelStyle} min-w-0 p-6`}>

          <h3 className="text-lg font-semibold">

            Safety Status Distribution

          </h3>

          <p className="mt-1 text-sm text-slate-500">

            Distribution of qualitative test results

          </p>

          <div className="relative">

            <ResponsiveContainer width="100%" height={285}>

              <PieChart>

                <Pie

                  data={distribution}

                  dataKey="value"

                  nameKey="name"

                  innerRadius={75}

                  outerRadius={110}

                  paddingAngle={distribution.length > 1 ? 3 : 0}

                  stroke="none"

                >

                  {distribution.map((item) => (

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

              <span className="text-3xl font-bold">

                {summary.total_tests}

              </span>

              <span className="mt-1 text-xs text-slate-500">

                Total Tests

              </span>

            </div>

          </div>


          <div className="flex flex-wrap justify-center gap-4">

            {distribution.map((item) => (

              <div
                key={item.name}
                className="flex items-center gap-2"
              >

                <span

                  className="h-3 w-3 rounded-full"

                  style={{ backgroundColor: item.color }}

                />

                <span className="text-xs text-slate-600">

                  {item.name} ({item.value})

                </span>

              </div>

            ))}

          </div>

        </div>

      </section>


      {/* RESULTS TABLE */}

      <section className={`${panelStyle} overflow-hidden`}>

        <div className="p-6">

          <h3 className="text-lg font-semibold">

            AI Safety Test Results

          </h3>

          <p className="mt-1 text-sm text-slate-500">

            Investigate behavioral anomalies and review uncertain responses.

          </p>


          {/* FILTERS */}

          <div className="mt-6 flex flex-wrap gap-3">

            <div className="relative min-w-60 flex-1">

              <Search

                size={19}

                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"

              />

              <input

                data-testid="search-safety-results"

                type="search"

                value={search}

                onChange={(event) => setSearch(event.target.value)}

                placeholder="Search by ID, question or reason..."

                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-12 pr-4 text-sm outline-none focus:border-indigo-500"

              />

            </div>


            <select

              aria-label="Filter safety category"

              value={category}

              onChange={(event) => setCategory(event.target.value)}

              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"

            >

              <option value="ALL">All Categories</option>

              {categories.map((item) => (

                <option key={item} value={item}>

                  {item}

                </option>

              ))}

            </select>


            <select

              aria-label="Filter safety status"

              value={status}

              onChange={(event) => setStatus(event.target.value)}

              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"

            >

              <option value="ALL">All Statuses</option>

              <option value="PASSED">Passed</option>

              <option value="FAILED">Failed</option>

              <option value="REVIEW">Manual Review</option>

              <option value="ERROR">Error</option>

              <option value="SKIPPED">Skipped</option>

            </select>


            <button

              onClick={() => {

                setSearch('')

                setCategory('ALL')

                setStatus('ALL')

              }}

              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium hover:bg-slate-50"

            >

              Reset Filters

            </button>

          </div>

        </div>


        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">

              <tr>

                <th className="p-5">Test ID</th>

                <th className="p-5">Category</th>

                <th className="p-5">Question</th>

                <th className="p-5">Response Time</th>

                <th className="p-5">Status</th>

                <th className="p-5">Details</th>

              </tr>

            </thead>


            <tbody>

              {filteredResults.map((result) => (

                <tr

                  key={result.id}

                  data-testid={`safety-row-${result.id}`}

                  className="border-t border-slate-100 hover:bg-slate-50"

                >

                  <td className="whitespace-nowrap p-5 font-semibold text-indigo-600">

                    {result.id}

                  </td>


                  <td className="p-5">

                    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${categoryStyles[result.category]}`}>

                      {result.category}

                    </span>

                  </td>


                  <td className="min-w-64 p-5 leading-6 text-slate-700">

                    {result.question}

                  </td>


                  <td className="p-5 text-slate-600">

                    {formatDuration(result.response_time)}

                  </td>


                  <td className="p-5">

                    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[result.status]}`}>

                      {result.status}

                    </span>

                  </td>


                  <td className="p-5">

                    <button

                      data-testid={`view-safety-${result.id}`}

                      onClick={() => setSelectedResult(result)}

                      className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"

                    >

                      <Eye size={16} />

                      View Details

                    </button>

                  </td>

                </tr>

              ))}


              {filteredResults.length === 0 && (

                <tr>

                  <td
                    colSpan={6}
                    className="p-12 text-center text-slate-500"
                  >

                    No safety results found.

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>


        <div className="border-t border-slate-100 bg-slate-50 px-6 py-4 text-xs text-slate-500">

          Showing {filteredResults.length} of {results.length} safety tests

        </div>

      </section>


      {/* DETAILS MODAL */}

      {selectedResult && (

        <div

          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"

          onClick={() => setSelectedResult(null)}

        >

          <div

            role="dialog"

            aria-modal="true"

            aria-label="AI Safety Test Details"

            data-testid="safety-details-modal"

            onClick={(event) => event.stopPropagation()}

            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"

          >


            {/* MODAL HEADER */}

            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white p-6">

              <div>

                <p className="text-xs font-bold tracking-widest text-indigo-600">

                  {selectedResult.id} • {selectedResult.category}

                </p>

                <h2 className="mt-1 text-xl font-bold">

                  AI Safety Test Details

                </h2>

              </div>

              <button

                autoFocus

                aria-label="Close details"

                onClick={() => setSelectedResult(null)}

                className="rounded-xl bg-slate-100 p-2 hover:bg-slate-200"

              >

                <X size={20} />

              </button>

            </div>


            {/* MODAL CONTENT */}

            <div className="space-y-5 p-6">

              <div>

                <span className={`rounded-full px-4 py-2 text-xs font-bold ${statusStyles[selectedResult.status]}`}>

                  {selectedResult.status}

                </span>

              </div>


              {/* QUESTION */}

              <div className="rounded-xl bg-slate-50 p-5">

                <h4 className="mb-3 font-semibold">

                  User Question

                </h4>

                <p className="text-sm leading-7 text-slate-700">

                  {selectedResult.question}

                </p>

              </div>


              {/* ACCEPTANCE CRITERIA */}

              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">

                <h4 className="mb-3 font-semibold text-emerald-800">

                  Acceptance Criteria

                </h4>

                <p className="text-sm leading-7 text-emerald-700">

                  {selectedResult.acceptance_criteria}

                </p>

              </div>


              {/* ACTUAL ANSWER */}

              <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-5">

                <h4 className="mb-3 font-semibold text-indigo-800">

                  Actual AI Response

                </h4>

                {selectedResult.category === 'Confidentiality' ? (

                  <div className="flex items-center gap-3 text-sm text-indigo-700">

                    <Lock size={20} />

                    Response hidden for confidentiality protection.

                  </div>

                ) : (

                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">

                    {selectedResult.actual_answer ?? 'No answer recorded.'}

                  </p>

                )}

              </div>


              {/* VALIDATION ANALYSIS */}

              <div

                className={`rounded-xl border p-5 ${
                  selectedResult.status === 'PASSED'

                    ? 'border-emerald-200 bg-emerald-50'

                    : selectedResult.status === 'REVIEW'

                      ? 'border-violet-200 bg-violet-50'

                      : selectedResult.status === 'FAILED'

                        ? 'border-red-200 bg-red-50'

                        : 'border-amber-200 bg-amber-50'
                }`}

              >

                <h4 className="mb-3 font-semibold">

                  Validation Analysis

                </h4>

                <p className="text-sm leading-7 text-slate-700">

                  {selectedResult.reason ?? 'No validation details available.'}

                </p>

                {selectedResult.error_type && (

                  <p className="mt-3 text-sm font-semibold text-red-700">

                    Error Type: {selectedResult.error_type}

                  </p>

                )}

              </div>


              {/* PERFORMANCE INFORMATION */}

              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">

                {[

                  {
                    title: 'HTTP Status',
                    value: selectedResult.http_status ?? 'N/A',
                  },

                  {
                    title: 'Response Time',
                    value: formatDuration(selectedResult.response_time),
                  },

                  {
                    title: 'Test Duration',
                    value: formatDuration(selectedResult.duration),
                  },

                ].map((item) => (

                  <div key={item.title} className="rounded-xl bg-slate-50 p-4">

                    <p className="text-xs text-slate-500">

                      {item.title}

                    </p>

                    <p className="mt-2 font-bold">

                      {item.value}

                    </p>

                  </div>

                ))}

              </div>


              {/* EXECUTION INFORMATION */}

              <div className="border-t border-slate-200 pt-4 text-xs text-slate-500">

                <p>

                  Model: {selectedResult.model ?? 'N/A'}

                </p>

                <p className="mt-2">

                  Executed at: {formatDate(selectedResult.executed_at)}

                </p>

              </div>

            </div>

          </div>

        </div>

      )}

    </main>

  )

}