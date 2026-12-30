import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import { Link } from 'react-router-dom'

import {
  AlertTriangle,
  CheckSquare,
  CircleCheck,
  Database,
  FileText,
  FolderOpen,
  ListChecks,
  LoaderCircle,
  Play,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'

import {
  getDashboardResults,
  getExecutionStatus,
  getTestCases,
  runSelectedTests,
} from '../services/api'

import type {
  ExecutionStatus,
  TestCasesResponse,
} from '../types'


// ============================================================
// 1. TYPES DES RESULTATS D'EXECUTION
// ============================================================

interface TestExecutionResult {

  id: string

  status: string

  category?: string

  question?: string

  expected_answer?: string

  actual_answer?: string | null

  expected_source?: string

  actual_source?: string | null

  response_time?: number | null

  api_duration?: number | null

  similarity_score?: number | null

  http_status?: number | null

  answer_correct?: boolean | null

  source_correct?: boolean | null

  performance_ok?: boolean | null

  error_type?: string | null

  error_message?: string | null

  error?: string | null

}


interface Campaign {

  ids: string[]

  startedAt?: string | null

}


// ============================================================
// 2. CONFIGURATION DES STYLES
// ============================================================

const panelStyle =
  'rounded-2xl border border-slate-200 bg-white shadow-sm'


const buttonStyle = `
  inline-flex
  items-center
  justify-center
  gap-2
  rounded-xl
  px-4
  py-3
  text-sm
  font-semibold
  transition-all
  duration-200
  disabled:cursor-not-allowed
  disabled:opacity-50
`


const categoryColors: Record<string, string> = {

  Transfers:
    'bg-blue-50 text-blue-700',

  Cards:
    'bg-violet-50 text-violet-700',

  Accounts:
    'bg-emerald-50 text-emerald-700',

  Loans:
    'bg-amber-50 text-amber-700',

  'Semantic Search':
    'bg-pink-50 text-pink-700',

}


// ============================================================
// 3. FORMATAGE DU TEMPS
// ============================================================

function formatSeconds(value?: number | null) {

  if (typeof value !== 'number') {
    return 'N/A'
  }

  return `${value.toFixed(3)} s`
}


function formatElapsedTime(seconds: number) {

  const minutes = Math.floor(seconds / 60)

  const remainingSeconds = seconds % 60

  return (
    `${String(minutes).padStart(2, '0')}:` +
    `${String(remainingSeconds).padStart(2, '0')}`
  )
}


// ============================================================
// 4. ANALYSE DES CAUSES D'ECHEC
// ============================================================

function getFailureReasons(
  result: TestExecutionResult
): string[] {

  const reasons: string[] = []


  // Timeout

  if (result.error_type === 'TIMEOUT') {

    reasons.push(

      'The chatbot request timed out' +

      (
        result.api_duration != null

          ? ` after ${formatSeconds(result.api_duration)}`

          : ''
      ) +

      '.'

    )
  }


  // Erreur HTTP

  if (
    result.http_status != null &&
    result.http_status !== 200
  ) {

    reasons.push(
      `Expected HTTP 200 but received HTTP ${result.http_status}.`
    )
  }


  // Réponse incorrecte

  if (
    result.actual_answer != null &&
    result.answer_correct === false
  ) {

    reasons.push(
      `The answer failed the expected value check. ` +
      `Expected value: ${result.expected_answer ?? 'N/A'}.`
    )
  }


  // Source documentaire incorrecte

  if (
    result.actual_answer != null &&
    result.source_correct === false
  ) {

    reasons.push(
      `Expected source: ${result.expected_source ?? 'N/A'}. ` +
      `Retrieved source: ${result.actual_source ?? 'None'}.`
    )
  }


  // Performance insuffisante

  if (
    result.performance_ok === false &&
    result.response_time != null &&
    !result.error_message
  ) {

    reasons.push(
      `Performance check failed. ` +
      `Response time: ${formatSeconds(result.response_time)}.`
    )
  }


  // Message exact retourné par le backend

  const backendError =
    result.error_message || result.error

  if (
    backendError &&
    !/^failed$/i.test(backendError)
  ) {

    reasons.push(backendError)
  }


  // Suppression des doublons

  return [...new Set(reasons)]
}


// ============================================================
// 5. COMPOSANT TEST EXECUTION DETAILS
// ============================================================

interface TestResultCardProps {

  result: TestExecutionResult

  single: boolean

}


function TestResultCard({

  result,

  single,

}: TestResultCardProps) {

  const passed = result.status === 'PASSED'

  const skipped = result.status === 'SKIPPED'

  const failureReasons = getFailureReasons(result)


  const statusColor = passed

    ? 'bg-emerald-100 text-emerald-700'

    : skipped

      ? 'bg-slate-100 text-slate-700'

      : 'bg-red-100 text-red-700'


  return (

    <details

      open={single || (!passed && !skipped)}

      data-testid={`result-${result.id}`}

      className={`
        overflow-hidden
        rounded-2xl
        border
        bg-white
        shadow-sm

        ${
          passed
            ? 'border-emerald-200'
            : skipped
              ? 'border-slate-200'
              : 'border-red-200'
        }
      `}

    >

      {/* HEADER DU RESULTAT */}

      <summary
        className="
          cursor-pointer
          px-6
          py-5
          text-sm
          font-medium
          text-slate-800
          hover:bg-slate-50
        "
      >

        <strong className="mr-4 text-indigo-600">

          {result.id}

        </strong>

        <span
          className={`
            mr-4
            rounded-full
            px-3
            py-1.5
            text-xs
            font-semibold
            ${statusColor}
          `}
        >

          {result.status}

        </span>

        <span>

          {result.question}

        </span>

      </summary>


      {/* CONTENU DU RESULTAT */}

      <div className="space-y-5 border-t border-slate-100 p-6">


        {/* QUESTION */}

        <div>

          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">

            Test Question

          </p>

          <p className="text-sm font-medium text-slate-800">

            {result.question ?? 'N/A'}

          </p>

        </div>


        {/* EXPECTED ANSWER ET ACTUAL ANSWER */}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">


          {/* EXPECTED ANSWER */}

          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-5">

            <div className="mb-3 flex items-center gap-2">

              <CircleCheck
                size={19}
                className="text-emerald-600"
              />

              <h4 className="text-sm font-semibold text-emerald-800">

                Expected Answer

              </h4>

            </div>

            <p className="text-base font-semibold text-emerald-700">

              {result.expected_answer ?? 'N/A'}

            </p>

          </div>


          {/* ACTUAL ANSWER */}

          <div className="min-w-0 rounded-xl border border-indigo-100 bg-indigo-50 p-5 lg:col-span-2">

            <div className="mb-3 flex items-center gap-2">

              <Database
                size={19}
                className="text-indigo-600"
              />

              <h4 className="text-sm font-semibold text-indigo-800">

                Actual Answer

              </h4>

            </div>

            <p

              data-testid={`actual-answer-${result.id}`}

              className="
                whitespace-pre-wrap
                break-words
                text-sm
                leading-7
                text-slate-800
                [overflow-wrap:anywhere]
              "

            >

              {
                result.actual_answer == null

                  ? 'No answer recorded.'

                  : result.actual_answer === ''

                    ? 'Empty answer.'

                    : result.actual_answer
              }

            </p>

          </div>

        </div>


        {/* FAILURE DETAILS */}

        {!passed && !skipped && (

          <div

            data-testid={`failure-${result.id}`}

            className="
              rounded-xl
              border
              border-red-200
              bg-red-50
              p-5
            "

          >

            <div className="mb-4 flex items-center gap-2">

              <AlertTriangle
                size={21}
                className="text-red-600"
              />

              <h4 className="font-semibold text-red-800">

                Failure Details

              </h4>

            </div>


            {result.error_type && (

              <div className="mb-4">

                <p className="mb-2 text-xs font-medium text-red-600">

                  Error Type

                </p>

                <span className="inline-flex rounded-lg bg-red-100 px-3 py-1.5 text-xs font-bold text-red-800">

                  {result.error_type}

                </span>

              </div>

            )}


            <p className="mb-2 text-sm font-semibold text-red-800">

              Failure Reason

            </p>


            {failureReasons.length > 0 ? (

              <ul className="list-disc space-y-2 break-words pl-5 text-sm leading-6 text-red-700">

                {failureReasons.map((reason, index) => (

                  <li key={index}>

                    {reason}

                  </li>

                ))}

              </ul>

            ) : (

              <p className="text-sm text-red-700">

                No further details recorded.
                Check the pytest output.

              </p>

            )}

          </div>

        )}


        {/* INFORMATIONS TECHNIQUES */}

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">


          {/* EXPECTED SOURCE */}

          <div className="rounded-xl bg-slate-50 p-4">

            <p className="text-xs font-medium text-slate-500">

              Expected Source

            </p>

            <div className="mt-3 flex items-center gap-2">

              <FileText
                size={17}
                className="text-indigo-500"
              />

              <p className="break-all text-sm font-semibold text-slate-800">

                {result.expected_source ?? 'N/A'}

              </p>

            </div>

          </div>


          {/* ACTUAL SOURCE */}

          <div className="rounded-xl bg-slate-50 p-4">

            <p className="text-xs font-medium text-slate-500">

              Retrieved Source

            </p>

            <div className="mt-3 flex items-center gap-2">

              <FileText
                size={17}
                className="text-indigo-500"
              />

              <p

                className={`
                  break-all
                  text-sm
                  font-semibold

                  ${
                    result.source_correct === false
                      ? 'text-red-600'
                      : 'text-slate-800'
                  }
                `}

              >

                {result.actual_source ?? 'N/A'}

              </p>

            </div>

          </div>


          {/* SIMILARITY SCORE */}

          <div className="rounded-xl bg-slate-50 p-4">

            <p className="text-xs font-medium text-slate-500">

              Similarity Score

            </p>

            <p className="mt-3 text-lg font-bold text-indigo-600">

              {
                result.similarity_score != null

                  ? result.similarity_score.toFixed(4)

                  : 'N/A'
              }

            </p>

          </div>


          {/* RESPONSE TIME */}

          <div className="rounded-xl bg-slate-50 p-4">

            <p className="text-xs font-medium text-slate-500">

              Response Time

            </p>

            <p

              className={`
                mt-3
                text-lg
                font-bold

                ${
                  result.performance_ok === false
                    ? 'text-red-600'
                    : 'text-slate-800'
                }
              `}

            >

              {formatSeconds(result.response_time)}

            </p>

          </div>


          {/* HTTP STATUS */}

          <div className="rounded-xl bg-slate-50 p-4">

            <p className="text-xs font-medium text-slate-500">

              HTTP Status

            </p>

            <p

              className={`
                mt-3
                text-lg
                font-bold

                ${
                  result.http_status === 200

                    ? 'text-emerald-600'

                    : result.http_status == null

                      ? 'text-slate-500'

                      : 'text-red-600'
                }
              `}

            >

              {result.http_status ?? 'N/A'}

            </p>

          </div>

        </div>


        {/* VALIDATION CHECKS */}

        <div className="rounded-xl border border-slate-200 p-5">

          <h4 className="mb-4 text-sm font-semibold text-slate-800">

            Validation Checks

          </h4>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

            {[

              {
                name: 'Expected Answer Match',
                value: result.answer_correct,
              },

              {
                name: 'Source Validation',
                value: result.source_correct,
              },

              {
                name: 'Performance Validation',
                value: result.performance_ok,
              },

            ].map((check) => (

              <div

                key={check.name}

                className="
                  flex
                  items-center
                  justify-between
                  gap-3
                  rounded-lg
                  bg-slate-50
                  p-3
                "

              >

                <span className="text-xs font-medium text-slate-600">

                  {check.name}

                </span>

                <span

                  className={`
                    rounded-full
                    px-2.5
                    py-1
                    text-xs
                    font-semibold

                    ${
                      check.value === true

                        ? 'bg-emerald-100 text-emerald-700'

                        : check.value === false

                          ? 'bg-red-100 text-red-700'

                          : 'bg-slate-200 text-slate-500'
                    }
                  `}

                >

                  {
                    check.value === true

                      ? 'PASSED'

                      : check.value === false

                        ? 'FAILED'

                        : 'N/A'
                  }

                </span>

              </div>

            ))}

          </div>

        </div>

      </div>

    </details>

  )
}


// ============================================================
// 6. COMPOSANT PRINCIPAL TEST MANAGEMENT
// ============================================================

export default function TestManagement() {


  // ==========================================================
  // STATES DU DATASET
  // ==========================================================

  const [data, setData] =
    useState<TestCasesResponse | null>(null)

  const [loading, setLoading] =
    useState(true)

  const [loadError, setLoadError] =
    useState('')


  // ==========================================================
  // STATES DES FILTRES
  // ==========================================================

  const [search, setSearch] =
    useState('')

  const [category, setCategory] =
    useState('All')

  const [selected, setSelected] =
    useState<string[]>([])


  // ==========================================================
  // STATES DE L'EXECUTION
  // ==========================================================

  const [checking, setChecking] =
    useState(true)

  const [starting, setStarting] =
    useState(false)

  const [campaign, setCampaign] =
    useState<Campaign | null>(null)

  const [elapsed, setElapsed] =
    useState(0)

  const [tracking, setTracking] =
    useState(true)


  // ==========================================================
  // STATES DES RESULTATS
  // ==========================================================

  const [summary, setSummary] =
    useState<ExecutionStatus | null>(null)

  const [results, setResults] =
    useState<TestExecutionResult[]>([])

  const [error, setError] =
    useState('')

  const [reportError, setReportError] =
    useState('')

  const [reading, setReading] =
    useState(false)

  const [retry, setRetry] =
    useState(0)


  // ==========================================================
  // REFERENCES
  // ==========================================================

  const executionLock =
    useRef(false)

  const submittedTests =
    useRef<string[]>([])

  const selectAllCheckbox =
    useRef<HTMLInputElement>(null)

  const resultsSection =
    useRef<HTMLDivElement>(null)


  const busy =

    checking ||

    starting ||

    campaign !== null ||

    reading


  // ==========================================================
  // 7. CHARGEMENT DU DATASET
  // ==========================================================

  const loadTestCases = useCallback(async () => {

    setLoading(true)

    setLoadError('')

    try {

      const response = await getTestCases()

      setData(response)


      const validIds = new Set(

        response.test_cases.map(
          (testCase) => testCase.id
        )

      )


      setSelected((previous) =>

        previous.filter(
          (id) => validIds.has(id)
        )

      )


      setCategory((previous) =>

        response.categories.includes(previous)

          ? previous

          : 'All'

      )

    } catch {

      setLoadError(
        'Unable to load the dataset. Check FastAPI and refresh the page.'
      )

    } finally {

      setLoading(false)
    }

  }, [])


  useEffect(() => {

    void loadTestCases()

  }, [loadTestCases])


  // ==========================================================
  // 8. VERIFICATION D'UNE CAMPAGNE EXISTANTE
  // ==========================================================

  useEffect(() => {

    let active = true

    getExecutionStatus()

      .then((status) => {

        if (
          !active ||
          status.status !== 'RUNNING'
        ) {
          return
        }

        setCampaign({

          ids: [],

          startedAt: status.started_at,

        })


        if (status.started_at) {

          const duration = Math.max(

            0,

            Math.floor(

              (
                Date.now() -
                Date.parse(status.started_at)
              ) / 1000

            )

          )

          setElapsed(duration)
        }

      })

      .catch(() => {

        if (active) {

          setError(
            'Unable to check the current campaign. Check FastAPI.'
          )
        }

      })

      .finally(() => {

        if (active) {
          setChecking(false)
        }

      })


    return () => {

      active = false
    }

  }, [])


  // ==========================================================
  // 9. EXECUTION DES TESTS SELECTIONNES
  // ==========================================================

  const handleRunSelectedTests = async () => {

    if (
      busy ||
      executionLock.current ||
      selected.length === 0
    ) {
      return
    }


    const testIds = [...selected]

    submittedTests.current = testIds

    executionLock.current = true


    setStarting(true)

    setElapsed(0)

    setError('')

    setReportError('')

    setSummary(null)

    setResults([])

    setTracking(true)


    try {

      await runSelectedTests(testIds)

      setCampaign({

        ids: testIds,

      })

    } catch (caughtError) {

      const response = (

        caughtError as {

          response?: {

            status?: number

            data?: {

              detail?: unknown

            }

          }

        }

      )?.response


      if (response?.status === 409) {

        setError(
          'Another test campaign is already running.'
        )

      } else {

        const detail = response?.data?.detail

        setError(

          typeof detail === 'string'

            ? detail

            : 'Unable to confirm campaign launch. Check the execution status.'

        )
      }

    } finally {

      setStarting(false)

      executionLock.current = false
    }
  }


  // ==========================================================
  // 10. CHRONOMETRE EN TEMPS REEL
  // ==========================================================

  useEffect(() => {

    if (!campaign) {
      return
    }

    const timer = window.setInterval(() => {

      setElapsed((previous) => previous + 1)

    }, 1000)


    return () => {

      window.clearInterval(timer)
    }

  }, [campaign])


  // ==========================================================
  // 11. SURVEILLANCE DE L'EXECUTION
  // ==========================================================

  useEffect(() => {

    if (!campaign || !tracking) {
      return
    }

    let active = true

    let timer: number

    let failures = 0

    let startedAt = campaign.startedAt


    const checkExecutionStatus = async () => {

      if (!campaign) {
        return
      }

      try {

        const status = await getExecutionStatus()

        if (!active) {
          return
        }

        failures = 0

        setError('')


        // Vérifier que la campagne n'a pas changé

        if (

          startedAt &&

          status.started_at &&

          startedAt !== status.started_at

        ) {

          setError(
            'The campaign changed. Results hidden to avoid displaying another execution.'
          )

          setCampaign(null)

          return
        }


        startedAt ||= status.started_at


        // Campagne terminée

        if (status.status === 'COMPLETED') {

          setSummary(status)

          setCampaign(null)


          if (campaign.ids.length > 0) {

            setReading(true)
          }

          return
        }


        // Erreur de la campagne

        if (status.status === 'ERROR') {

          setError(

            [
              status.error,
              status.message,
            ]

              .filter(Boolean)

              .join(' — ') ||

            'Test campaign failed.'

          )

          setCampaign(null)

          return
        }


        // Exécution interrompue

        if (status.status !== 'RUNNING') {

          setError('Test campaign interrupted.')

          setCampaign(null)

          return
        }

      } catch {

        if (!active) {
          return
        }

        failures += 1

        if (failures >= 3) {

          setTracking(false)

          setError(
            'Unable to retrieve execution status. Check your connection.'
          )

          return
        }

        setError(
          'Connection interrupted. Retrying...'
        )
      }


      if (active) {

        timer = window.setTimeout(

          checkExecutionStatus,

          3000

        )
      }
    }


    timer = window.setTimeout(

      checkExecutionStatus,

      3000

    )


    return () => {

      active = false

      window.clearTimeout(timer)
    }

  }, [campaign, tracking])


  // ==========================================================
  // 12. RECUPERATION DES REPONSES EXACTES DU CHATBOT
  // ==========================================================

  useEffect(() => {

    if (!summary || !reading) {
      return
    }

    let active = true


    const loadExecutionResults = async (
      execution: ExecutionStatus
    ) => {

      try {

        const report = await getDashboardResults()

        if (!active) {
          return
        }


        const testIds = submittedTests.current


        const rows =
          report.results as unknown as TestExecutionResult[]


        if (!Array.isArray(rows)) {

          throw new Error(
            'Invalid test report structure.'
          )
        }


        const resultsById = new Map(

          rows.map((result) => [

            result.id,

            result,

          ])

        )


        // Vérification de la date du rapport

        const reportDate = Date.parse(

          report.summary.execution_date

        )


        const startTime = execution.started_at

          ? Date.parse(execution.started_at)

          : null


        const endTime = execution.finished_at

          ? Date.parse(execution.finished_at)

          : null


        // Empêcher l'affichage d'un ancien rapport

        if (

          rows.length !== testIds.length ||

          execution.total_tests !== testIds.length ||

          testIds.some(
            (id) => !resultsById.has(id)
          ) ||

          !Number.isFinite(reportDate) ||

          (
            startTime !== null &&
            reportDate < startTime - 1000
          ) ||

          (
            endTime !== null &&
            reportDate > endTime + 1000
          )

        ) {

          setReportError(
            'The latest report does not match this campaign. Details hidden.'
          )

          return
        }


        // Respecter l'ordre des tests sélectionnés

        const selectedResults = testIds.map(

          (id) => resultsById.get(id)!

        )


        setResults(selectedResults)

      } catch {

        if (active) {

          setReportError(
            'Unable to retrieve the execution report.'
          )
        }

      } finally {

        if (active) {

          setReading(false)
        }
      }
    }


    void loadExecutionResults(summary)


    return () => {

      active = false
    }

  }, [summary, reading, retry])


  // ==========================================================
  // 13. SCROLL AUTOMATIQUE VERS LES RESULTATS
  // ==========================================================

  useEffect(() => {

    if (
      results.length > 0 ||
      error ||
      reportError
    ) {

      resultsSection.current?.scrollIntoView({

        behavior: 'smooth',

        block: 'nearest',

      })
    }

  }, [results, error, reportError])


  // ==========================================================
  // 14. RECHERCHE ET FILTRAGE
  // ==========================================================

  const searchQuery = search.trim().toLowerCase()


  const filteredTests = (

    data?.test_cases ?? []

  ).filter((testCase) => {

    const matchesCategory =

      category === 'All' ||

      testCase.category === category


    const matchesSearch = [

      testCase.id,

      testCase.category,

      testCase.question,

      testCase.expected_answer,

      testCase.expected_source,

    ].some((value) =>

      value.toLowerCase().includes(searchQuery)

    )


    return matchesCategory && matchesSearch

  })


  // ==========================================================
  // 15. GESTION DE LA SELECTION
  // ==========================================================

  const selectedIds = new Set(selected)


  const allSelected =

    filteredTests.length > 0 &&

    filteredTests.every((testCase) =>

      selectedIds.has(testCase.id)

    )


  const someSelected = filteredTests.some(

    (testCase) => selectedIds.has(testCase.id)

  )


  useEffect(() => {

    if (selectAllCheckbox.current) {

      selectAllCheckbox.current.indeterminate =

        someSelected && !allSelected
    }

  }, [someSelected, allSelected])


  const toggleTest = (id: string) => {

    setSelected((previous) =>

      previous.includes(id)

        ? previous.filter(
            (testId) => testId !== id
          )

        : [...previous, id]

    )
  }


  const toggleSelectAll = () => {

    const updatedSelection = new Set(selected)

    filteredTests.forEach((testCase) => {

      if (allSelected) {

        updatedSelection.delete(testCase.id)

      } else {

        updatedSelection.add(testCase.id)
      }

    })

    setSelected([...updatedSelection])
  }


  const resetFilters = () => {

    setSearch('')

    setCategory('All')
  }


  const closeResults = () => {

    setSummary(null)

    setResults([])

    setReportError('')
  }


  // ==========================================================
  // 16. KPI CARDS
  // ==========================================================

  const statistics = [

    {
      title: 'Total Test Cases',
      value: data?.total_tests ?? 0,
      icon: ListChecks,
      color: 'bg-indigo-50 text-indigo-600',
    },

    {
      title: 'Categories',
      value: data?.total_categories ?? 0,
      icon: FolderOpen,
      color: 'bg-violet-50 text-violet-600',
    },

    {
      title: 'Selected Tests',
      value: selected.length,
      icon: CheckSquare,
      color: 'bg-emerald-50 text-emerald-600',
    },

    {
      title: 'Matching Tests',
      value: filteredTests.length,
      icon: Search,
      color: 'bg-amber-50 text-amber-600',
    },

  ]


  // ==========================================================
  // 17. INTERFACE UTILISATEUR
  // ==========================================================

  return (

    <main

      data-testid="test-management-page"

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

      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">

        <div>

          <p className="mb-2 text-xs font-bold tracking-widest text-indigo-600">

            TEST AUTOMATION

          </p>

          <h1 className="text-3xl font-bold tracking-tight">

            Test Management

          </h1>

          <p className="mt-2 text-sm text-slate-500">

            Manage, execute and analyze automated AI test cases.

          </p>

        </div>


        <button

          data-testid="refresh-test-cases"

          onClick={loadTestCases}

          disabled={loading || busy}

          className={`
            ${buttonStyle}
            bg-indigo-600
            text-white
            hover:bg-indigo-700
          `}

        >

          <RefreshCw

            size={18}

            className={loading ? 'animate-spin' : ''}

          />

          Refresh Data

        </button>

      </header>


      {/* ================================================== */}
      {/* LOADING ET ERREURS */}
      {/* ================================================== */}

      {loading && !data && (

        <div className="flex items-center justify-center gap-3 py-20">

          <LoaderCircle
            size={30}
            className="animate-spin text-indigo-600"
          />

          <p className="text-slate-500">

            Loading test cases...

          </p>

        </div>

      )}


      {loadError && (

        <div

          role="alert"

          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"

        >

          {loadError}

        </div>

      )}


      {data && (

        <>


          {/* ============================================== */}
          {/* PROJECT BANNER */}
          {/* ============================================== */}

          <section

            className="
              mb-7
              flex
              items-center
              justify-between
              gap-5
              rounded-2xl
              bg-gradient-to-r
              from-indigo-700
              to-violet-600
              p-7
              text-white
            "

          >

            <div>

              <p className="mb-2 text-xs font-semibold tracking-widest text-indigo-200">

                TEST REPOSITORY

              </p>

              <h2 className="text-2xl font-bold">

                FinTrust Banking Dataset

              </h2>

              <p className="mt-2 text-sm text-indigo-100">

                RAG Evaluation • Gemini • Automated API Testing

              </p>

            </div>

            <div className="rounded-2xl bg-white/10 p-5">

              <Database size={36} />

            </div>

          </section>


          {/* ============================================== */}
          {/* STATISTICS */}
          {/* ============================================== */}

          <section className="mb-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

            {statistics.map((stat) => {

              const Icon = stat.icon

              return (

                <div

                  key={stat.title}

                  className={`${panelStyle} p-6`}

                >

                  <div className="flex items-center justify-between">

                    <p className="text-sm font-medium text-slate-500">

                      {stat.title}

                    </p>

                    <div className={`rounded-xl p-3 ${stat.color}`}>

                      <Icon size={22} />

                    </div>

                  </div>

                  <p

                    data-testid={

                      stat.title === 'Selected Tests'

                        ? 'selected-count'

                        : undefined

                    }

                    className="mt-3 text-3xl font-bold text-slate-900"

                  >

                    {stat.value}

                  </p>

                </div>

              )
            })}

          </section>


          {/* ============================================== */}
          {/* TEST CASE REPOSITORY */}
          {/* ============================================== */}

          <section className={`${panelStyle} overflow-hidden`}>

            <div className="p-6">

              <h3 className="text-lg font-semibold">

                Test Case Repository

              </h3>

              <p className="mt-1 text-sm text-slate-500">

                Search, filter and select the scenarios to execute.

              </p>


              {/* SEARCH AND FILTERS */}

              <div className="mt-6 flex flex-wrap gap-4">


                {/* SEARCH INPUT */}

                <div className="relative min-w-64 flex-1">

                  <Search

                    size={20}

                    className="
                      absolute
                      left-4
                      top-1/2
                      -translate-y-1/2
                      text-slate-400
                    "

                  />

                  <input

                    type="search"

                    aria-label="Search test cases"

                    data-testid="search-test-cases"

                    value={search}

                    onChange={(event) =>

                      setSearch(event.target.value)

                    }

                    placeholder="Search by ID, question, answer or source..."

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


                {/* CATEGORY FILTER */}

                <select

                  aria-label="Filter by category"

                  data-testid="category-filter"

                  value={category}

                  onChange={(event) =>

                    setCategory(event.target.value)

                  }

                  className="
                    rounded-xl
                    border
                    border-slate-200
                    bg-white
                    px-5
                    py-3
                    text-sm
                    outline-none
                    focus:border-indigo-500
                  "

                >

                  <option value="All">

                    All Categories

                  </option>

                  {data.categories.map((item) => (

                    <option key={item} value={item}>

                      {item}

                    </option>

                  ))}

                </select>


                {/* RESET FILTERS */}

                <button

                  data-testid="reset-filters"

                  onClick={resetFilters}

                  className={`
                    ${buttonStyle}
                    border
                    border-slate-200
                    bg-white
                    text-slate-700
                    hover:bg-slate-50
                  `}

                >

                  Reset Filters

                </button>

              </div>


              {/* ========================================== */}
              {/* ACTION BUTTONS */}
              {/* ========================================== */}

              <div className="mt-5 flex flex-wrap items-center gap-3">


                {/* SELECT ALL */}

                <button

                  data-testid="select-all-tests"

                  disabled={
                    busy || filteredTests.length === 0
                  }

                  onClick={toggleSelectAll}

                  className={`
                    ${buttonStyle}
                    bg-indigo-50
                    text-indigo-700
                    hover:bg-indigo-100
                  `}

                >

                  <CheckSquare size={17} />

                  {
                    allSelected

                      ? 'Deselect All'

                      : 'Select All'
                  }

                </button>


                {/* CLEAR SELECTION */}

                <button

                  data-testid="clear-selection"

                  disabled={busy || selected.length === 0}

                  onClick={() => setSelected([])}

                  className={`
                    ${buttonStyle}
                    border
                    border-slate-200
                    text-slate-600
                    hover:bg-slate-50
                  `}

                >

                  <Trash2 size={17} />

                  Clear Selection

                </button>


                {/* SELECTED COUNT */}

                <span className="text-sm font-semibold text-indigo-600">

                  {selected.length} selected

                </span>


                {/* RUN SELECTED TESTS */}

                <button

                  data-testid="run-selected-tests"

                  onClick={handleRunSelectedTests}

                  disabled={

                    busy ||

                    loading ||

                    selected.length === 0

                  }

                  className={`
                    ${buttonStyle}
                    ml-auto
                    bg-emerald-600
                    text-white
                    shadow-sm
                    hover:bg-emerald-700
                  `}

                >

                  {starting || campaign ? (

                    <>

                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />

                      Running Tests...

                      <span className="rounded-lg bg-white/20 px-2 py-1 text-xs">

                        {formatElapsedTime(elapsed)}

                      </span>

                    </>

                  ) : (

                    <>

                      <Play
                        size={17}
                        fill="currentColor"
                      />

                      Run Selected Tests ({selected.length})

                    </>

                  )}

                </button>

              </div>


              {/* ========================================== */}
              {/* EXECUTION RESULTS SECTION */}
              {/* ========================================== */}

              <div

                ref={resultsSection}

                className="space-y-4"

              >


                {/* EXECUTION ERROR */}

                {error && (

                  <div

                    role="alert"

                    className="
                      mt-5
                      rounded-xl
                      border
                      border-red-200
                      bg-red-50
                      p-5
                      text-sm
                      text-red-700
                    "

                  >

                    {error}

                    {!tracking && (

                      <button

                        onClick={() => setTracking(true)}

                        className="ml-3 font-semibold underline"

                      >

                        Resume monitoring

                      </button>

                    )}

                  </div>

                )}


                {/* RUNNING CAMPAIGN */}

                {(campaign || starting) && (

                  <div

                    role="status"

                    className="
                      mt-6
                      flex
                      flex-wrap
                      items-center
                      justify-between
                      gap-4
                      rounded-xl
                      border
                      border-indigo-200
                      bg-indigo-50
                      p-5
                    "

                  >

                    <div className="flex items-center gap-4">

                      <LoaderCircle
                        size={28}
                        className="animate-spin text-indigo-600"
                      />

                      <div>

                        <p className="font-semibold text-indigo-800">

                          Test Campaign Running

                        </p>

                        <p className="mt-1 text-sm text-indigo-600">

                          Executing automated test cases...

                        </p>

                      </div>

                    </div>

                    <div className="rounded-xl bg-white px-4 py-3">

                      <p className="text-xs text-slate-500">

                        Elapsed Time

                      </p>

                      <p className="mt-1 text-xl font-bold text-indigo-600">

                        {formatElapsedTime(elapsed)}

                      </p>

                    </div>

                  </div>

                )}


                {/* ======================================== */}
                {/* CAMPAIGN COMPLETED */}
                {/* ======================================== */}

                {summary && (

                  <>

                    <div

                      role="status"

                      className={`
                        mt-6
                        flex
                        flex-wrap
                        items-center
                        gap-5
                        rounded-xl
                        border
                        p-5

                        ${
                          summary.failed > 0 ||
                          summary.errors > 0

                            ? 'border-amber-200 bg-amber-50 text-amber-800'

                            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        }
                      `}

                    >

                      {summary.failed > 0 ||
                      summary.errors > 0 ? (

                        <AlertTriangle size={30} />

                      ) : (

                        <CircleCheck size={30} />

                      )}


                      <div>

                        <h3 className="font-semibold">

                          Campaign Completed

                        </h3>

                        <p className="mt-2 text-sm">

                          {summary.total_tests} tests •{' '}

                          {summary.passed} passed •{' '}

                          {summary.failed} failed •{' '}

                          {summary.errors} errors •{' '}

                          {summary.skipped} skipped

                        </p>

                        <p className="mt-1 text-sm">

                          Pass Rate:{' '}

                          {
                            summary.pass_rate != null

                              ? `${summary.pass_rate.toFixed(2)}%`

                              : 'N/A'
                          }

                          {' '}• Duration:{' '}

                          {formatSeconds(summary.duration)}

                        </p>

                      </div>


                      <Link

                        to="/#results"

                        className="
                          ml-auto
                          rounded-lg
                          bg-white
                          px-4
                          py-2
                          text-sm
                          font-semibold
                          text-indigo-600
                          shadow-sm
                          hover:bg-indigo-50
                        "

                      >

                        View Results

                      </Link>


                      <button

                        aria-label="Close results"

                        disabled={reading}

                        onClick={closeResults}

                        className="rounded-lg p-2 hover:bg-white/60"

                      >

                        <X size={19} />

                      </button>

                    </div>


                    {/* LOADING RESULT DETAILS */}

                    {reading && (

                      <div className="flex items-center justify-center gap-3 py-6">

                        <LoaderCircle

                          size={22}

                          className="animate-spin text-indigo-600"

                        />

                        <p className="text-sm text-slate-500">

                          Loading chatbot answers...

                        </p>

                      </div>

                    )}


                    {/* REPORT ERROR */}

                    {reportError && (

                      <div

                        role="alert"

                        className="rounded-xl bg-red-50 p-5 text-sm text-red-700"

                      >

                        {reportError}

                        <button

                          onClick={() => {

                            setReportError('')

                            setRetry((previous) => previous + 1)

                            setReading(true)

                          }}

                          className="ml-3 font-semibold underline"

                        >

                          Reload report

                        </button>

                      </div>

                    )}


                    {/* ==================================== */}
                    {/* TEST EXECUTION DETAILS */}
                    {/* ==================================== */}

                    {results.length > 0 && (

                      <div className="mt-6">

                        <div className="mb-5 flex items-center justify-between">

                          <div>

                            <h3 className="text-lg font-bold text-slate-900">

                              Test Execution Details

                            </h3>

                            <p className="mt-1 text-sm text-slate-500">

                              Compare expected answers with actual AI responses.

                            </p>

                          </div>

                          <span className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600">

                            {results.length} Results

                          </span>

                        </div>


                        <div className="space-y-4">

                          {results.map((result) => (

                            <TestResultCard

                              key={result.id}

                              result={result}

                              single={results.length === 1}

                            />

                          ))}

                        </div>

                      </div>

                    )}

                  </>

                )}

              </div>

            </div>


            {/* ============================================== */}
            {/* TEST CASES TABLE */}
            {/* ============================================== */}

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">


                {/* TABLE HEADER */}

                <thead

                  className="
                    bg-slate-50
                    text-xs
                    uppercase
                    tracking-wide
                    text-slate-500
                  "

                >

                  <tr>

                    <th className="p-5">

                      <input

                        ref={selectAllCheckbox}

                        type="checkbox"

                        aria-label="Select all visible tests"

                        checked={allSelected}

                        onChange={toggleSelectAll}

                        disabled={

                          busy ||

                          filteredTests.length === 0

                        }

                        className="h-4 w-4 cursor-pointer accent-indigo-600"

                      />

                    </th>


                    <th className="p-5">

                      Test ID

                    </th>

                    <th className="p-5">

                      Category

                    </th>

                    <th className="p-5">

                      Question

                    </th>

                    <th className="p-5">

                      Expected Answer

                    </th>

                    <th className="p-5">

                      Expected Source

                    </th>

                  </tr>

                </thead>


                {/* TABLE BODY */}

                <tbody>

                  {filteredTests.map((testCase) => {

                    const isSelected = selectedIds.has(
                      testCase.id
                    )

                    return (

                      <tr

                        key={testCase.id}

                        data-testid={`test-row-${testCase.id}`}

                        className={`
                          border-t
                          border-slate-100
                          transition-colors

                          ${
                            isSelected

                              ? 'bg-indigo-50'

                              : 'hover:bg-slate-50'
                          }
                        `}

                      >


                        {/* CHECKBOX */}

                        <td className="p-5">

                          <input

                            type="checkbox"

                            data-testid={`checkbox-${testCase.id}`}

                            aria-label={`Select ${testCase.id}`}

                            checked={isSelected}

                            disabled={busy}

                            onChange={() =>

                              toggleTest(testCase.id)

                            }

                            className="
                              h-4
                              w-4
                              cursor-pointer
                              accent-indigo-600
                            "

                          />

                        </td>


                        {/* TEST ID */}

                        <td className="whitespace-nowrap p-5 font-semibold text-indigo-600">

                          {testCase.id}

                        </td>


                        {/* CATEGORY */}

                        <td className="p-5">

                          <span

                            className={`
                              whitespace-nowrap
                              rounded-full
                              px-3
                              py-1.5
                              text-xs
                              font-semibold

                              ${
                                categoryColors[testCase.category] ??

                                'bg-slate-100 text-slate-700'
                              }
                            `}

                          >

                            {testCase.category}

                          </span>

                        </td>


                        {/* QUESTION */}

                        <td className="min-w-72 p-5 leading-6 text-slate-700">

                          {testCase.question}

                        </td>


                        {/* EXPECTED ANSWER */}

                        <td className="whitespace-nowrap p-5 font-semibold text-emerald-700">

                          {testCase.expected_answer}

                        </td>


                        {/* EXPECTED SOURCE */}

                        <td className="whitespace-nowrap p-5">

                          <div className="flex items-center gap-2">

                            <FileText

                              size={17}

                              className="text-indigo-500"

                            />

                            <span className="text-slate-600">

                              {testCase.expected_source}

                            </span>

                          </div>

                        </td>

                      </tr>

                    )
                  })}


                  {/* EMPTY STATE */}

                  {filteredTests.length === 0 && (

                    <tr>

                      <td

                        colSpan={6}

                        className="p-12 text-center"

                      >

                        <Search

                          size={34}

                          className="mx-auto mb-4 text-slate-300"

                        />

                        <p className="font-semibold text-slate-700">

                          No test cases found

                        </p>

                        <p className="mt-2 text-sm text-slate-500">

                          Try another search or reset your filters.

                        </p>

                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>


            {/* ============================================== */}
            {/* TABLE FOOTER */}
            {/* ============================================== */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">

              <p className="text-xs text-slate-500">

                Showing {filteredTests.length} of{' '}

                {data.total_tests} test cases

              </p>

              <p className="text-xs font-semibold text-indigo-600">

                {selected.length} selected

              </p>

            </div>

          </section>

        </>

      )}

    </main>

  )
}