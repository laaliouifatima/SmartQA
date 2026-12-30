import {
  useState,
  useEffect,
  useRef,
} from 'react'

import {
  Play,
  LoaderCircle,
  CircleCheck,
  CircleX,
  X,
} from 'lucide-react'

import axios from 'axios'

import {
  runAllTests,
  getExecutionStatus,
} from '../services/api'


// ============================================================
// 1. PROPS
// ============================================================

interface RunAllTestsProps {
  onComplete: () => Promise<void>
}


// ============================================================
// 2. COMPOSANT PRINCIPAL
// ============================================================

export default function RunAllTests({
  onComplete,
}: RunAllTestsProps) {

  const [running, setRunning] = useState(false)

  const [message, setMessage] = useState('')

  const [error, setError] = useState('')

  const [elapsedTime, setElapsedTime] = useState(0)

  const startingRef = useRef(false)


  // ============================================================
  // 3. VERIFICATION AU CHARGEMENT DE LA PAGE
  // ============================================================

  useEffect(() => {

    let active = true

    const checkInitialStatus = async () => {

      try {

        const execution = await getExecutionStatus()

        if (
          active &&
          execution.status === 'RUNNING'
        ) {

          setRunning(true)

          setMessage(
            'Test campaign already running...'
          )

        }

      } catch (error) {

        console.error(
          'Unable to retrieve execution status:',
          error
        )

      }

    }

    void checkInitialStatus()

    return () => {
      active = false
    }

  }, [])


  // ============================================================
  // 4. CHRONOMETRE
  // ============================================================

  useEffect(() => {

    if (!running) return

    const timer = window.setInterval(() => {

      setElapsedTime((previous) => previous + 1)

    }, 1000)

    return () => {
      window.clearInterval(timer)
    }

  }, [running])


  // ============================================================
  // 5. SUIVI AUTOMATIQUE DE L'EXECUTION
  // ============================================================

  useEffect(() => {

    if (!running) return

    let active = true

    let timer: number | undefined

    const checkExecutionStatus = async () => {

      try {

        const execution = await getExecutionStatus()

        if (!active) return

        setError('')


        // CAMPAGNE TERMINEE

        if (execution.status === 'COMPLETED') {

          setRunning(false)

          setMessage(
            `Campaign completed — ${execution.total_tests} tests, ` +
            `${execution.passed} passed, ` +
            `${execution.failed} failed, ` +
            `${execution.errors} errors.`
          )

          await onComplete()

          return

        }


        // ERREUR D'EXECUTION

        if (execution.status === 'ERROR') {

          setRunning(false)

          setMessage('')

          setError(
            execution.error ||
            execution.message ||
            'Test execution failed.'
          )

          return

        }


        // CAMPAGNE INTERROMPUE

        if (execution.status === 'IDLE') {

          setRunning(false)

          setMessage('')

          setError(
            'No active campaign found. Check the backend.'
          )

          return

        }


        // CAMPAGNE EN COURS

        setMessage(
          'Executing automated test cases...'
        )

      } catch (error) {

        if (!active) return

        console.error(
          'Execution status error:',
          error
        )

        setError(
          'Unable to retrieve execution status. Retrying...'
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

  }, [running, onComplete])


  // ============================================================
  // 6. LANCEMENT DE TOUS LES TESTS
  // ============================================================

  const handleRunTests = async () => {

    if (running || startingRef.current) return

    startingRef.current = true

    setError('')

    setMessage('Starting test campaign...')

    setElapsedTime(0)

    try {

      await runAllTests()

      setRunning(true)

      setMessage(
        'Executing automated test cases...'
      )

    } catch (error) {

      console.error(
        'Test execution failed:',
        error
      )

      setMessage('')

      if (axios.isAxiosError(error)) {

        if (error.response?.status === 409) {

          setRunning(true)

          setMessage(
            'A test campaign is already running.'
          )

          return

        }

        const detail = error.response?.data?.detail

        setError(
          typeof detail === 'string'
            ? detail
            : 'Unable to start tests. Check the FastAPI server.'
        )

      } else {

        setError(
          'Unexpected error while starting tests.'
        )

      }

    } finally {

      startingRef.current = false

    }

  }


  // ============================================================
  // 7. FORMATAGE DU TEMPS
  // ============================================================

  const formatTime = (seconds: number) => {

    const minutes = Math.floor(seconds / 60)

    const remainingSeconds = seconds % 60

    return (
      `${String(minutes).padStart(2, '0')}:` +
      `${String(remainingSeconds).padStart(2, '0')}`
    )

  }


  // ============================================================
  // 8. FERMETURE DES NOTIFICATIONS
  // ============================================================

  const closeNotification = () => {

    setMessage('')

    setError('')

  }


  // ============================================================
  // 9. INTERFACE UTILISATEUR
  // ============================================================

  return (

    <>

      {/* RUN ALL TESTS BUTTON */}

      <button
        type="button"
        onClick={handleRunTests}
        disabled={running}
        data-testid="run-all-tests"
        className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition ${
          running
            ? 'cursor-not-allowed bg-emerald-500 opacity-80'
            : 'bg-emerald-600 hover:bg-emerald-700 hover:shadow-md'
        }`}
      >

        {running ? (

          <>

            <LoaderCircle
              size={18}
              className="animate-spin"
            />

            Running Tests...

            <span className="ml-1 rounded-md bg-white/20 px-2 py-0.5 text-xs">

              {formatTime(elapsedTime)}

            </span>

          </>

        ) : (

          <>

            <Play
              size={17}
              fill="currentColor"
            />

            Run All Tests

          </>

        )}

      </button>


      {/* NOTIFICATION */}

      {(message || error) && (

        <div
          role={error ? 'alert' : 'status'}
          className="fixed right-5 bottom-5 z-50 w-[calc(100%-2.5rem)] max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
        >

          <div className="flex items-start gap-3">


            {/* STATUS ICON */}

            <div
              className={`rounded-xl p-3 ${
                error
                  ? 'bg-red-100 text-red-600'
                  : running || startingRef.current
                    ? 'bg-indigo-100 text-indigo-600'
                    : 'bg-emerald-100 text-emerald-600'
              }`}
            >

              {error ? (

                <CircleX size={23} />

              ) : running || startingRef.current ? (

                <LoaderCircle
                  size={23}
                  className="animate-spin"
                />

              ) : (

                <CircleCheck size={23} />

              )}

            </div>


            {/* NOTIFICATION CONTENT */}

            <div className="flex-1">

              <h3 className="text-sm font-semibold text-slate-900">

                {error
                  ? 'Execution Alert'
                  : running || startingRef.current
                    ? 'Test Campaign Running'
                    : 'Campaign Completed'}

              </h3>

              <p className="mt-1 text-sm text-slate-500">

                {error || message}

              </p>


              {/* EXECUTION TIMER */}

              {running && (

                <p className="mt-3 text-xs font-semibold text-indigo-600">

                  Elapsed time: {formatTime(elapsedTime)}

                </p>

              )}

            </div>


            {/* CLOSE BUTTON */}

            {!running && (

              <button
                type="button"
                onClick={closeNotification}
                aria-label="Close notification"
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >

                <X size={17} />

              </button>

            )}

          </div>

        </div>

      )}

    </>

  )

}