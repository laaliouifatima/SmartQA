import {
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  Play,
  LoaderCircle,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  X,
  BrainCircuit,
  RefreshCw,
} from 'lucide-react'

import axios from 'axios'

import {
  runAIEvaluation,
  getAIEvaluationExecutionStatus,
} from '../services/api'

import type {
  AIEvaluationExecutionStatus,
} from '../types'


// ============================================================
// 1. CONFIGURATION
// ============================================================

const POLLING_INTERVAL = 3000

const NOTIFICATION_DURATION = 10000

const MAX_CONNECTION_ERRORS = 3


// ============================================================
// 2. TYPES
// ============================================================

interface RunAIEvaluationProps {

  onCompleted: () => Promise<void> | void

}


type NotificationType =

  | 'success'

  | 'warning'

  | 'error'


interface Notification {

  type: NotificationType

  title: string

  message: string

  result?: AIEvaluationExecutionStatus

}


// ============================================================
// 3. FORMATAGE DU CHRONOMETRE
// ============================================================

function formatElapsedTime(seconds: number): string {

  const hours = Math.floor(seconds / 3600)

  const minutes = Math.floor(
    (seconds % 3600) / 60
  )

  const remainingSeconds = seconds % 60


  if (hours > 0) {

    return [

      hours,

      minutes,

      remainingSeconds,

    ]

      .map((value) =>

        String(value).padStart(2, '0')

      )

      .join(':')

  }


  return [

    minutes,

    remainingSeconds,

  ]

    .map((value) =>

      String(value).padStart(2, '0')

    )

    .join(':')

}


// ============================================================
// 4. FORMATAGE DES SCORES AI
// ============================================================

function formatScore(

  score: number | null

): string {

  if (score === null) {

    return 'N/A'

  }

  return `${(score * 100).toFixed(2)}%`

}


// ============================================================
// 5. COMPOSANT PRINCIPAL
// ============================================================

export default function RunAIEvaluation({

  onCompleted,

}: RunAIEvaluationProps) {


  // ==========================================================
  // 6. STATES
  // ==========================================================

  const [running, setRunning] =

    useState(false)


  const [starting, setStarting] =

    useState(false)


  const [checking, setChecking] =

    useState(true)


  const [monitoring, setMonitoring] =

    useState(true)


  const [elapsedTime, setElapsedTime] =

    useState(0)


  const [notification, setNotification] =

    useState<Notification | null>(null)


  // ==========================================================
  // 7. REFERENCES
  // ==========================================================

  const executionLock = useRef(false)

  const startTimeRef = useRef<number | null>(null)

  const campaignStartRef = useRef<string | null>(null)

  const onCompletedRef = useRef(onCompleted)


  useEffect(() => {

    onCompletedRef.current = onCompleted

  }, [onCompleted])


  const busy = running || starting || checking


  // ==========================================================
  // 8. RECUPERATION D'UNE CAMPAGNE EN COURS
  // ==========================================================

  useEffect(() => {

    let active = true


    const checkExistingCampaign = async () => {

      try {

        const status =
          await getAIEvaluationExecutionStatus()


        if (!active) {

          return

        }


        if (status.status === 'RUNNING') {

          executionLock.current = true

          campaignStartRef.current = status.started_at


          const elapsed = Math.max(

            0,

            Math.floor(status.duration ?? 0)

          )


          startTimeRef.current =

            Date.now() - elapsed * 1000


          setElapsedTime(elapsed)

          setRunning(true)

          setMonitoring(true)

        }

      } catch {

        if (active) {

          setNotification({

            type: 'error',

            title: 'Connection Error',

            message:
              'Unable to check AI evaluation status.',

          })

        }

      } finally {

        if (active) {

          setChecking(false)

        }

      }

    }


    void checkExistingCampaign()


    return () => {

      active = false

    }

  }, [])


  // ==========================================================
  // 9. CHRONOMETRE EN TEMPS REEL
  // ==========================================================

  useEffect(() => {

    if (!running) {

      return

    }


    const timer = window.setInterval(() => {

      if (startTimeRef.current === null) {

        return

      }


      const elapsed = Math.max(

        0,

        Math.floor(

          (
            Date.now() - startTimeRef.current
          ) / 1000

        )

      )


      setElapsedTime(elapsed)

    }, 1000)


    return () => {

      window.clearInterval(timer)

    }

  }, [running])


  // ==========================================================
  // 10. FERMETURE AUTOMATIQUE DES NOTIFICATIONS
  // ==========================================================

  useEffect(() => {

    if (

      !notification ||

      notification.type === 'error'

    ) {

      return

    }


    const timer = window.setTimeout(() => {

      setNotification(null)

    }, NOTIFICATION_DURATION)


    return () => {

      window.clearTimeout(timer)

    }

  }, [notification])


  // ==========================================================
  // 11. SURVEILLANCE AUTOMATIQUE DE LA CAMPAGNE
  // ==========================================================

  useEffect(() => {

    if (!running || !monitoring) {

      return

    }


    let active = true

    let pollingTimer: number

    let connectionErrors = 0


    const stopExecution = () => {

      executionLock.current = false

      startTimeRef.current = null

      campaignStartRef.current = null

      setRunning(false)

    }


    const checkStatus = async () => {

      try {

        const status =
          await getAIEvaluationExecutionStatus()


        if (!active) {

          return

        }


        connectionErrors = 0


        // Vérification de l'identité de la campagne

        if (

          campaignStartRef.current &&

          status.started_at &&

          campaignStartRef.current !== status.started_at

        ) {

          stopExecution()

          setNotification({

            type: 'warning',

            title: 'Campaign Changed',

            message:
              'Another evaluation has started. Refresh the dashboard.',

          })

          return

        }


        if (status.started_at) {

          campaignStartRef.current = status.started_at

        }


        // ====================================================
        // CAMPAGNE EN COURS
        // ====================================================

        if (status.status === 'RUNNING') {

          if (status.duration !== null) {

            const elapsed = Math.max(

              0,

              Math.floor(status.duration)

            )

            startTimeRef.current =

              Date.now() - elapsed * 1000

            setElapsedTime(elapsed)

          }


          pollingTimer = window.setTimeout(

            checkStatus,

            POLLING_INTERVAL

          )

          return

        }


        // ====================================================
        // CAMPAGNE TERMINEE
        // ====================================================

        if (status.status === 'COMPLETED') {

          stopExecution()


          if (status.duration !== null) {

            setElapsedTime(
              Math.floor(status.duration)
            )

          }


          const hasIssues =

            status.failed > 0 ||

            status.errors > 0


          setNotification({

            type: hasIssues ? 'warning' : 'success',

            title: hasIssues

              ? 'AI Evaluation Completed with Issues'

              : 'AI Evaluation Completed',

            message: status.message,

            result: status,

          })


          // Actualisation du dashboard

          try {

            await onCompletedRef.current()

          } catch {

            setNotification({

              type: 'warning',

              title: 'Evaluation Completed',

              message:

                'Evaluation finished but the dashboard ' +

                'could not be refreshed.',

              result: status,

            })

          }

          return

        }


        // ====================================================
        // ERREUR TECHNIQUE
        // ====================================================

        if (status.status === 'ERROR') {

          stopExecution()

          setNotification({

            type: 'error',

            title: 'AI Evaluation Failed',

            message:

              status.error ||

              status.message ||

              'An unexpected evaluation error occurred.',

          })

          return

        }


        // ====================================================
        // CAMPAGNE INTERROMPUE
        // ====================================================

        if (status.status === 'IDLE') {

          stopExecution()

          setNotification({

            type: 'warning',

            title: 'Evaluation Interrupted',

            message:

              'The backend is idle. Check the execution logs.',

          })

        }

      } catch {

        if (!active) {

          return

        }


        connectionErrors += 1


        if (connectionErrors >= MAX_CONNECTION_ERRORS) {

          setMonitoring(false)

          setNotification({

            type: 'error',

            title: 'Connection Lost',

            message:

              'Unable to retrieve the evaluation status. ' +

              'The campaign may still be running.',

          })

          return

        }


        pollingTimer = window.setTimeout(

          checkStatus,

          POLLING_INTERVAL

        )

      }

    }


    pollingTimer = window.setTimeout(

      checkStatus,

      POLLING_INTERVAL

    )


    return () => {

      active = false

      window.clearTimeout(pollingTimer)

    }

  }, [running, monitoring])


  // ==========================================================
  // 12. LANCEMENT DE L'EVALUATION AI
  // ==========================================================

  const handleRunEvaluation = async () => {

    if (busy || executionLock.current) {

      return

    }


    executionLock.current = true

    setStarting(true)

    setNotification(null)

    setElapsedTime(0)

    setMonitoring(true)

    campaignStartRef.current = null

    startTimeRef.current = Date.now()


    try {

      const response = await runAIEvaluation()


      if (response.status !== 'RUNNING') {

        throw new Error(
          'Unexpected AI evaluation response.'
        )

      }


      setRunning(true)

    } catch (error) {

      if (

        axios.isAxiosError(error) &&

        error.response?.status === 409

      ) {

        // Une campagne existe déjà côté backend

        setRunning(true)

        setMonitoring(true)

        setNotification({

          type: 'warning',

          title: 'Evaluation Already Running',

          message:

            'Monitoring the existing AI evaluation campaign.',

        })

        return

      }


      executionLock.current = false

      startTimeRef.current = null


      let message = 'Unable to start AI evaluation.'


      if (axios.isAxiosError(error)) {

        const detail = error.response?.data?.detail


        if (typeof detail === 'string') {

          message = detail

        } else if (!error.response) {

          message =

            'Unable to confirm the campaign launch. ' +

            'Check the backend status before retrying.'

        }

      } else if (error instanceof Error) {

        message = error.message

      }


      setNotification({

        type: 'error',

        title: 'AI Evaluation Error',

        message,

      })

    } finally {

      setStarting(false)

    }

  }


  // ==========================================================
  // 13. REPRISE DE LA SURVEILLANCE
  // ==========================================================

  const resumeMonitoring = () => {

    setNotification(null)

    setMonitoring(true)

  }


  // ==========================================================
  // 14. INTERFACE DU COMPOSANT
  // ==========================================================

  return (

    <>


      {/* ================================================== */}
      {/* RUN AI EVALUATION BUTTON */}
      {/* ================================================== */}

      <button

        type="button"

        data-testid="run-ai-evaluation"

        onClick={handleRunEvaluation}

        disabled={busy}

        className={`
          flex
          items-center
          justify-center
          gap-3
          rounded-xl
          px-5
          py-3.5
          text-sm
          font-semibold
          text-white
          shadow-sm
          transition-all
          duration-200

          ${
            busy

              ? 'cursor-not-allowed bg-emerald-500 opacity-80'

              : 'bg-emerald-600 hover:bg-emerald-700 hover:shadow-md'
          }
        `}

      >


        {/* INITIAL CHECK */}

        {checking ? (

          <>

            <LoaderCircle

              size={19}

              className="animate-spin"

            />

            Checking Status...

          </>


        ) : starting ? (

          <>

            <LoaderCircle

              size={19}

              className="animate-spin"

            />

            Starting Evaluation...

          </>


        ) : running ? (

          <>

            <LoaderCircle

              size={19}

              className="animate-spin"

            />

            {monitoring

              ? 'Evaluating AI...'

              : 'Monitoring Paused'

            }

            <span

              data-testid="ai-evaluation-timer"

              className="
                rounded-lg
                bg-white/20
                px-2.5
                py-1
                text-xs
                font-bold
              "

            >

              {formatElapsedTime(elapsedTime)}

            </span>

          </>


        ) : (

          <>

            <Play

              size={18}

              fill="currentColor"

            />

            Run AI Evaluation

          </>

        )}

      </button>


      {/* ================================================== */}
      {/* RUNNING NOTIFICATION */}
      {/* ================================================== */}

      {running && monitoring && !notification && (

        <div

          role="status"

          data-testid="ai-evaluation-running"

          className="
            fixed
            bottom-6
            right-6
            z-50
            w-[calc(100%-3rem)]
            max-w-sm
            rounded-2xl
            border
            border-slate-200
            bg-white
            p-5
            shadow-xl
          "

        >

          <div className="flex items-start gap-4">


            <div className="rounded-xl bg-indigo-100 p-3">

              <BrainCircuit

                size={26}

                className="animate-pulse text-indigo-600"

              />

            </div>


            <div className="flex-1">

              <h3 className="font-semibold text-slate-900">

                AI Evaluation Running

              </h3>

              <p className="mt-2 text-sm text-slate-500">

                Evaluating AI responses with DeepEval...

              </p>


              <div className="mt-3 flex items-center gap-2">

                <LoaderCircle

                  size={16}

                  className="animate-spin text-indigo-600"

                />

                <span className="text-xs font-semibold text-indigo-600">

                  Gemini Judge Active

                </span>

              </div>


              <p className="mt-3 text-sm font-semibold text-indigo-600">

                Elapsed time: {formatElapsedTime(elapsedTime)}

              </p>

            </div>

          </div>

        </div>

      )}


      {/* ================================================== */}
      {/* RESUME MONITORING BUTTON */}
      {/* ================================================== */}

      {running && !monitoring && (

        <button

          type="button"

          onClick={resumeMonitoring}

          className="
            flex
            items-center
            gap-2
            rounded-xl
            bg-amber-100
            px-4
            py-3
            text-sm
            font-semibold
            text-amber-700
            hover:bg-amber-200
          "

        >

          <RefreshCw size={17} />

          Resume Monitoring

        </button>

      )}


      {/* ================================================== */}
      {/* FINAL NOTIFICATION */}
      {/* ================================================== */}

      {notification && (

        <div

          role={

            notification.type === 'error'

              ? 'alert'

              : 'status'

          }

          data-testid="ai-evaluation-notification"

          className="
            fixed
            bottom-6
            right-6
            z-50
            w-[calc(100%-3rem)]
            max-w-sm
            rounded-2xl
            border
            border-slate-200
            bg-white
            p-5
            shadow-xl
          "

        >

          <div className="flex items-start gap-4">


            {/* NOTIFICATION ICON */}

            <div

              className={`
                rounded-xl
                p-3

                ${
                  notification.type === 'success'

                    ? 'bg-emerald-100'

                    : notification.type === 'warning'

                      ? 'bg-amber-100'

                      : 'bg-red-100'
                }
              `}

            >

              {notification.type === 'success' && (

                <CheckCircle2

                  size={25}

                  className="text-emerald-600"

                />

              )}


              {notification.type === 'warning' && (

                <AlertTriangle

                  size={25}

                  className="text-amber-600"

                />

              )}


              {notification.type === 'error' && (

                <XCircle

                  size={25}

                  className="text-red-600"

                />

              )}

            </div>


            {/* NOTIFICATION CONTENT */}

            <div className="min-w-0 flex-1">

              <h3 className="font-semibold text-slate-900">

                {notification.title}

              </h3>


              <p className="mt-2 break-words text-sm leading-6 text-slate-500">

                {notification.message}

              </p>


              {/* EVALUATION STATISTICS */}

              {notification.result && (

                <div className="mt-4 space-y-3">


                  <div className="flex flex-wrap gap-2">

                    <span className="rounded-lg bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">

                      {notification.result.passed} Passed

                    </span>

                    <span className="rounded-lg bg-red-50 px-2 py-1 text-xs font-semibold text-red-700">

                      {notification.result.failed} Failed

                    </span>

                    <span className="rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">

                      {notification.result.errors} Errors

                    </span>

                  </div>


                  {/* ANSWER RELEVANCY */}

                  <div className="flex justify-between gap-3 text-xs">

                    <span className="text-slate-500">

                      Answer Relevancy

                    </span>

                    <span className="font-semibold text-indigo-600">

                      {formatScore(

                        notification.result.average_answer_relevancy

                      )}

                    </span>

                  </div>


                  {/* FAITHFULNESS */}

                  <div className="flex justify-between gap-3 text-xs">

                    <span className="text-slate-500">

                      Faithfulness

                    </span>

                    <span className="font-semibold text-indigo-600">

                      {formatScore(

                        notification.result.average_faithfulness

                      )}

                    </span>

                  </div>


                  {/* PASS RATE */}

                  <div className="flex justify-between gap-3 text-xs">

                    <span className="text-slate-500">

                      Pass Rate

                    </span>

                    <span className="font-semibold text-slate-800">

                      {

                        notification.result.pass_rate !== null

                          ? `${notification.result.pass_rate.toFixed(2)}%`

                          : 'N/A'

                      }

                    </span>

                  </div>


                  {/* DURATION */}

                  <div className="flex justify-between gap-3 border-t border-slate-100 pt-3 text-xs">

                    <span className="text-slate-500">

                      Campaign Duration

                    </span>

                    <span className="font-semibold text-slate-800">

                      {

                        notification.result.duration !== null

                          ? `${notification.result.duration.toFixed(2)}s`

                          : 'N/A'

                      }

                    </span>

                  </div>

                </div>

              )}

            </div>


            {/* CLOSE NOTIFICATION */}

            <button

              type="button"

              aria-label="Close notification"

              onClick={() => setNotification(null)}

              className="
                rounded-lg
                p-1
                text-slate-400
                transition
                hover:bg-slate-100
                hover:text-slate-700
              "

            >

              <X size={18} />

            </button>

          </div>

        </div>

      )}

    </>

  )

}