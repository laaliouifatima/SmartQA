import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  ClipboardList,
  CircleCheck,
  CircleX,
  Clock3,
  RefreshCw,
  Activity,
  Database,
  Target,
  AlertTriangle,
} from 'lucide-react'

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  ReferenceLine,
} from 'recharts'

import KPICard from '../components/KPICard'

import RunAllTests from '../components/RunAllTests'


import { getDashboardResults } from '../services/api'

import type { DashboardReport } from '../types'


// ============================================================
// 1. DASHBOARD OVERVIEW
// ============================================================

export default function Overview() {

  const [report, setReport] =
    useState<DashboardReport | null>(null)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const requestId = useRef(0)


  // ============================================================
  // 2. CHARGEMENT DES RESULTATS DEPUIS FASTAPI
  // ============================================================

  const loadDashboard = useCallback(
    async (): Promise<void> => {

      const id = ++requestId.current

      setLoading(true)

      setError('')

      try {

        const data = await getDashboardResults()

        if (id === requestId.current) {
          setReport(data)
        }

      } catch (error) {

        console.error(
          'Dashboard loading failed:',
          error
        )

        if (id === requestId.current) {

          setError(
            'Unable to load dashboard results. Check FastAPI or start a test campaign.'
          )

        }

      } finally {

        if (id === requestId.current) {
          setLoading(false)
        }

      }

    },
    []
  )


  // ============================================================
  // 3. CHARGEMENT INITIAL DU DASHBOARD
  // ============================================================

  useEffect(() => {

    void loadDashboard()

    return () => {
      requestId.current += 1
    }

  }, [loadDashboard])


  // ============================================================
  // 4. INTERFACE PRINCIPALE
  // ============================================================

  return (

    <main
      id="overview"
      className="min-h-screen bg-slate-50 p-6 lg:ml-64 lg:p-9"
    >

      {/* ====================================================
          HEADER
      ==================================================== */}

      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">

        <div>

          <p className="mb-2 text-xs font-bold tracking-widest text-indigo-600">
            QUALITY ENGINEERING
          </p>

          <h1 className="text-3xl font-bold text-slate-900">
            Dashboard Overview
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor your AI quality, reliability and performance.
          </p>

        </div>


        {/* ACTION BUTTONS */}

        <div className="flex flex-wrap items-start gap-3">


          {/* RUN ALL TESTS */}

          <RunAllTests
            onComplete={loadDashboard}
          />


          {/* REFRESH DATA */}

          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            data-testid="refresh-dashboard"
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >

            <RefreshCw
              size={17}
              className={
                loading ? 'animate-spin' : ''
              }
            />

            {loading ? 'Refreshing...' : 'Refresh Data'}

          </button>

        </div>

      </header>


      {/* ====================================================
          GESTION DES ERREURS
      ==================================================== */}

      {error && (

        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"
        >

          <AlertTriangle size={22} />

          <div>

            <h3 className="font-semibold">
              Dashboard Error
            </h3>

            <p className="mt-1 text-sm">

              {report
                ? 'Refresh failed. Showing previous results.'
                : error}

            </p>

          </div>

        </div>

      )}


      {/* ====================================================
          LOADING
      ==================================================== */}

      {loading && !report && (

        <div
          role="status"
          className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm"
        >

          <RefreshCw
            size={35}
            className="animate-spin text-indigo-600"
          />

          <h3 className="mt-5 text-lg font-semibold text-slate-900">
            Loading Dashboard
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Retrieving your latest test results...
          </p>

        </div>

      )}


      {/* ====================================================
          AFFICHAGE DU RAPPORT
      ==================================================== */}

      {report && (

        <ReportContent report={report} />

      )}

    </main>

  )
}


// ============================================================
// 5. CONTENU DU RAPPORT
// ============================================================

interface ReportContentProps {
  report: DashboardReport
}


function ReportContent({
  report,
}: ReportContentProps) {

  const { summary, results } = report


  // ============================================================
  // 6. DONNEES DU GRAPHIQUE CIRCULAIRE
  // ============================================================

  const pieData = [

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


  // ============================================================
  // 7. DONNEES DU GRAPHIQUE DE PERFORMANCE
  // ============================================================

  const performanceData = results.map((test) => ({

    name: test.id,

    time: test.response_time,

  }))


  // ============================================================
  // 8. FORMATAGE DES POURCENTAGES
  // ============================================================

  const formatPercent = (
    value: number | null
  ): string => {

    return value === null
      ? 'N/A'
      : `${value.toFixed(2)}%`

  }


  return (

    <>

      {/* ====================================================
          PROJECT BANNER
      ==================================================== */}

      <section className="mb-7 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-gradient-to-r from-indigo-700 to-violet-600 p-7 text-white">

        <div>

          <p className="text-xs font-semibold tracking-widest text-indigo-200">
            ACTIVE PROJECT
          </p>

          <h2 className="mt-2 text-2xl font-bold">
            FinTrust AI Assistant
          </h2>

          <p className="mt-2 text-sm text-indigo-100">
            RAG Evaluation • Gemini • LangChain • DeepEval
          </p>

        </div>


        {/* LAST EXECUTION */}

        <div className="rounded-xl bg-white/15 px-5 py-4">

          <p className="text-xs text-indigo-100">
            Last Test Execution
          </p>

          <p className="mt-2 text-sm font-semibold">

            {new Date(
              summary.execution_date
            ).toLocaleString('en-GB')}

          </p>

        </div>

      </section>


      {/* ====================================================
          KPI CARDS
      ==================================================== */}

      <section
        id="metrics"
        className="mb-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
      >


        {/* TOTAL TESTS */}

        <KPICard
          title="Total Tests"
          value={summary.total_tests}
          description="Latest test campaign"
          icon={ClipboardList}
          color="bg-indigo-100 text-indigo-600"
        />


        {/* PASSED TESTS */}

        <KPICard
          title="Passed Tests"
          value={summary.passed}
          description={`${formatPercent(
            summary.pass_rate
          )} pass rate`}
          icon={CircleCheck}
          color="bg-emerald-100 text-emerald-600"
        />


        {/* FAILED TESTS */}

        <KPICard
          title="Failed Tests"
          value={summary.failed}
          description="Tests requiring investigation"
          icon={CircleX}
          color="bg-red-100 text-red-600"
        />


        {/* AVERAGE RESPONSE TIME */}

        <KPICard
          title="Avg. Response Time"
          value={
            summary.average_response_time === null
              ? 'N/A'
              : `${summary.average_response_time.toFixed(3)}s`
          }
          description="Completed responses only"
          icon={Clock3}
          color="bg-amber-100 text-amber-600"
        />

      </section>


      {/* ====================================================
          CHARTS
      ==================================================== */}

      <section className="mb-7 grid grid-cols-1 gap-6 xl:grid-cols-2">


        {/* ==================================================
            TEST EXECUTION STATUS
        ================================================== */}

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h3 className="text-lg font-semibold text-slate-900">
            Test Execution Status
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Distribution of test results
          </p>

          <div className="mt-5 h-72">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <PieChart>

                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="55%"
                  outerRadius="80%"
                  paddingAngle={4}
                  cornerRadius={5}
                >

                  {pieData.map((entry) => (

                    <Cell
                      key={entry.name}
                      fill={entry.color}
                    />

                  ))}

                </Pie>

                <Tooltip />

                <Legend />

              </PieChart>

            </ResponsiveContainer>

          </div>

        </div>


        {/* ==================================================
            RESPONSE TIME ANALYSIS
        ================================================== */}

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h3 className="text-lg font-semibold text-slate-900">
            Response Time Analysis
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Processing time per test in seconds
          </p>

          <div className="mt-5 h-72">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <BarChart data={performanceData}>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />

                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12 }}
                />

                <YAxis
                  tick={{ fontSize: 12 }}
                  unit="s"
                />

                <Tooltip />


                {/* PERFORMANCE THRESHOLD */}

                <ReferenceLine
                  y={5}
                  stroke="#EF4444"
                  strokeDasharray="5 5"
                  label="5s target"
                  ifOverflow="extendDomain"
                />


                {/* RESPONSE TIME BARS */}

                <Bar
                  dataKey="time"
                  name="Response Time (s)"
                  radius={[7, 7, 0, 0]}
                  maxBarSize={55}
                >

                  {performanceData.map((entry) => (

                    <Cell
                      key={entry.name}
                      fill={
                        entry.time !== null &&
                        entry.time > 5
                          ? '#F87171'
                          : '#6366F1'
                      }
                    />

                  ))}

                </Bar>

              </BarChart>

            </ResponsiveContainer>

          </div>

          <p className="mt-2 text-xs text-slate-400">
            Tests without a response are excluded from latency values.
          </p>

        </div>

      </section>


      {/* ====================================================
          RAG QUALITY METRICS
      ==================================================== */}

      <section className="mb-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <h3 className="text-lg font-semibold text-slate-900">
          RAG Quality Metrics
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Based on available answers and retrieved documents
        </p>


        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">


          {/* RETRIEVAL ACCURACY */}

          <div className="rounded-xl bg-indigo-50 p-5">

            <Database
              size={24}
              className="text-indigo-600"
            />

            <p className="mt-3 text-sm text-slate-600">
              Retrieval Accuracy
            </p>

            <h3 className="mt-2 text-2xl font-bold text-indigo-700">

              {formatPercent(
                summary.retrieval_accuracy
              )}

            </h3>

          </div>


          {/* EXPECTED VALUE MATCH */}

          <div className="rounded-xl bg-emerald-50 p-5">

            <Target
              size={24}
              className="text-emerald-600"
            />

            <p className="mt-3 text-sm text-slate-600">
              Expected Value Match
            </p>

            <h3 className="mt-2 text-2xl font-bold text-emerald-700">

              {formatPercent(
                summary.expected_value_match
              )}

            </h3>

          </div>


          {/* AVERAGE SIMILARITY SCORE */}

          <div className="rounded-xl bg-violet-50 p-5">

            <Activity
              size={24}
              className="text-violet-600"
            />

            <p className="mt-3 text-sm text-slate-600">
              Average Similarity Score
            </p>

            <h3 className="mt-2 text-2xl font-bold text-violet-700">

              {summary.average_similarity_score
                ?.toFixed(4) ?? 'N/A'}

            </h3>

          </div>

        </div>

      </section>


      {/* ====================================================
          LATEST TEST RESULTS
      ==================================================== */}

      <section
        id="results"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >

        <div className="p-6">

          <h3 className="text-lg font-semibold text-slate-900">
            Latest Test Results
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Detailed results from the latest automated campaign
          </p>

        </div>


        {/* TABLE */}

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">


            {/* TABLE HEADER */}

            <thead className="bg-slate-50 text-xs uppercase text-slate-500">

              <tr>

                <th className="px-6 py-4">
                  Test ID
                </th>

                <th className="px-6 py-4">
                  Category
                </th>

                <th className="px-6 py-4">
                  Source
                </th>

                <th className="px-6 py-4">
                  Similarity
                </th>

                <th className="px-6 py-4">
                  Time
                </th>

                <th className="px-6 py-4">
                  Status
                </th>

                <th className="px-6 py-4">
                  Error Type
                </th>

              </tr>

            </thead>


            {/* TABLE BODY */}

            <tbody>

              {results.map((test) => (

                <tr
                  key={test.id}
                  className="border-t border-slate-100 transition hover:bg-slate-50"
                >


                  {/* TEST ID */}

                  <td className="whitespace-nowrap px-6 py-5 font-semibold text-indigo-600">

                    {test.id}

                  </td>


                  {/* CATEGORY */}

                  <td className="px-6 py-5">

                    {test.category}

                  </td>


                  {/* SOURCE */}

                  <td className="px-6 py-5">

                    {test.actual_source ?? 'N/A'}

                  </td>


                  {/* SIMILARITY SCORE */}

                  <td className="px-6 py-5">

                    {test.similarity_score
                      ?.toFixed(4) ?? 'N/A'}

                  </td>


                  {/* RESPONSE TIME */}

                  <td className="px-6 py-5">

                    {test.response_time !== null
                      ? `${test.response_time.toFixed(3)}s`
                      : 'N/A'}

                  </td>


                  {/* TEST STATUS */}

                  <td className="px-6 py-5">

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        test.status === 'PASSED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : test.status === 'SKIPPED'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-red-100 text-red-700'
                      }`}
                    >

                      {test.status}

                    </span>

                  </td>


                  {/* ERROR TYPE */}

                  <td className="px-6 py-5 text-xs text-slate-500">

                    {test.error_type ?? '—'}

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </section>

    </>

  )
}