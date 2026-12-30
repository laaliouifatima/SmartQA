import { useState } from 'react'

import MarkdownResponse from '../components/MarkdownResponse'

import {
  Bot,
  Send,
  Sparkles,
  Database,
  Clock3,
  RefreshCw,
  FileText,
  Trash2,
  GitCompareArrows,
  AlertTriangle,
} from 'lucide-react'

import {
  sendChatMessage,
  sendRAGMessage,
} from '../services/api'

import type {
  ChatResponse,
  RAGChatResponse,
} from '../types'


// ============================================================
// 1. TYPES
// ============================================================

type Mode = 'llm' | 'rag' | 'compare'


// ============================================================
// 2. AVAILABLE MODES
// ============================================================

const modes: {
  id: Mode
  label: string
}[] = [

  {
    id: 'llm',
    label: 'LLM Only',
  },

  {
    id: 'rag',
    label: 'RAG Enabled',
  },

  {
    id: 'compare',
    label: 'Compare',
  },

]


// ============================================================
// 3. SUGGESTED PROMPTS
// ============================================================

const suggestions = [

  'Quel est le plafond journalier de virement ?',

  'Combien coûte la carte Visa Gold ?',

  'Quel est le taux du crédit immobilier ?',

  'Comment ouvrir un compte bancaire ?',

]


// ============================================================
// 4. MAIN COMPONENT
// ============================================================

export default function AIPlayground() {

  const [question, setQuestion] = useState('')

  const [mode, setMode] = useState<Mode>('compare')

  const [loading, setLoading] = useState(false)

  const [llmResponse, setLlmResponse] =
    useState<ChatResponse | null>(null)

  const [ragResponse, setRagResponse] =
    useState<RAGChatResponse | null>(null)

  const [llmTime, setLlmTime] =
    useState<number | null>(null)

  const [ragTime, setRagTime] =
    useState<number | null>(null)

  const [llmError, setLlmError] = useState('')

  const [ragError, setRagError] = useState('')

  const [submittedQuestion, setSubmittedQuestion] =
    useState('')


  // ==========================================================
  // 5. RESET RESULTS
  // ==========================================================

  function clearResults() {

    setLlmResponse(null)

    setRagResponse(null)

    setLlmError('')

    setRagError('')

    setLlmTime(null)

    setRagTime(null)

    setSubmittedQuestion('')

  }


  // ==========================================================
  // 6. CLEAR PLAYGROUND
  // ==========================================================

  function clearPlayground() {

    clearResults()

    setQuestion('')

  }


  // ==========================================================
  // 7. STANDARD LLM EXECUTION
  // ==========================================================

  async function runLLM(input: string) {

    const start = performance.now()

    try {

      const response = await sendChatMessage(input)

      setLlmResponse(response)

      setLlmTime(
        (performance.now() - start) / 1000
      )

    } catch {

      setLlmError(
        'Unable to generate the LLM response.'
      )

    }

  }


  // ==========================================================
  // 8. RAG EXECUTION
  // ==========================================================

  async function runRAG(input: string) {

    const start = performance.now()

    try {

      const response = await sendRAGMessage(input)

      setRagResponse(response)

      setRagTime(
        (performance.now() - start) / 1000
      )

    } catch {

      setRagError(
        'Unable to generate the RAG response. Check the API connection or service availability.'
      )

    }

  }


  // ==========================================================
  // 9. HANDLE TEST EXECUTION
  // ==========================================================

  async function handleSubmit() {

    const input = question.trim()

    if (!input || loading) {
      return
    }

    clearResults()

    setSubmittedQuestion(input)

    setLoading(true)

    try {

      if (mode === 'compare') {

        await Promise.all([
          runLLM(input),
          runRAG(input),
        ])

      } else if (mode === 'llm') {

        await runLLM(input)

      } else {

        await runRAG(input)

      }

    } finally {

      setLoading(false)

    }

  }


  // ==========================================================
  // 10. INTERFACE
  // ==========================================================

  return (

    <main
      data-testid="ai-playground-page"
      className="min-h-screen bg-slate-50 p-6 lg:ml-64 lg:p-9"
    >


      {/* ================================================== */}
      {/* HEADER                                             */}
      {/* ================================================== */}

      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">

        <div>

          <p className="mb-2 text-xs font-bold tracking-widest text-indigo-600">

            GENERATIVE AI TESTING

          </p>

          <h1
            data-testid="playground-title"
            className="text-3xl font-bold text-slate-900"
          >

            AI Playground

          </h1>

          <p className="mt-2 text-sm text-slate-500">

            Compare AI responses with and without
            retrieval-augmented generation.

          </p>

        </div>


        {/* CLEAR BUTTON */}

        <button
          data-testid="clear-playground"
          disabled={loading}
          onClick={clearPlayground}
          className="
            flex items-center gap-2
            rounded-xl border border-slate-200
            bg-white px-4 py-3
            text-sm text-slate-600
            hover:bg-slate-100
            disabled:opacity-50
          "
        >

          <Trash2 size={17} />

          Clear

        </button>

      </header>


      {/* ================================================== */}
      {/* QUESTION PANEL                                     */}
      {/* ================================================== */}

      <section
        data-testid="question-panel"
        className="mb-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >

        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-indigo-100 p-3">

              <Sparkles
                size={22}
                className="text-indigo-600"
              />

            </div>

            <div>

              <h2 className="font-semibold text-slate-900">

                Test your AI Assistant

              </h2>

              <p className="text-xs text-slate-500">

                FinTrust Bank

              </p>

            </div>

          </div>


          {/* MODE SELECTOR */}

          <div
            data-testid="mode-selector"
            className="flex flex-wrap rounded-xl bg-slate-100 p-1"
          >

            {modes.map((item) => (

              <button

                key={item.id}

                data-testid={`mode-${item.id}`}

                disabled={loading}

                aria-pressed={mode === item.id}

                onClick={() => {

                  setMode(item.id)

                  clearResults()

                }}

                className={`
                  rounded-lg px-4 py-2
                  text-sm font-medium transition
                  ${
                    mode === item.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-indigo-600'
                  }
                `}
              >

                {item.label}

              </button>

            ))}

          </div>

        </div>


        {/* QUESTION INPUT */}

        <textarea

          data-testid="question-input"

          value={question}

          aria-label="Question"

          maxLength={1000}

          disabled={loading}

          onChange={(event) =>
            setQuestion(event.target.value)
          }

          placeholder="Ask a banking question or test the AI assistant..."

          className="
            h-32 w-full resize-none
            rounded-xl border border-slate-200
            bg-slate-50 p-5 text-sm
            outline-none transition
            focus:border-indigo-500
            focus:ring-2 focus:ring-indigo-100
            disabled:opacity-60
          "
        />


        {/* CHARACTER COUNTER AND BUTTON */}

        <div className="mt-3 flex items-center justify-between">

          <span
            data-testid="character-counter"
            className="text-xs text-slate-400"
          >

            {question.length} / 1000 characters

          </span>


          {/* RUN TEST BUTTON */}

          <button

            data-testid="run-ai-test"

            onClick={handleSubmit}

            disabled={loading || !question.trim()}

            className="
              flex items-center gap-2
              rounded-xl bg-indigo-600
              px-6 py-3 text-sm
              font-semibold text-white
              transition hover:bg-indigo-700
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >

            {loading ? (

              <RefreshCw
                size={18}
                className="animate-spin"
              />

            ) : (

              <Send size={18} />

            )}

            {loading ? 'Generating...' : 'Run Test'}

          </button>

        </div>


        {/* LOADING INDICATOR */}

        {loading && (

          <div
            data-testid="ai-loading"
            role="status"
            className="
              mt-5 flex items-center gap-3
              rounded-xl border border-indigo-100
              bg-indigo-50 p-4
              text-sm text-indigo-700
            "
          >

            <RefreshCw
              size={17}
              className="animate-spin"
            />

            Processing your question...

          </div>

        )}


        {/* SUGGESTED PROMPTS */}

        <p className="mb-3 mt-6 text-xs font-semibold uppercase tracking-wider text-slate-400">

          Suggested prompts

        </p>

        <div
          data-testid="suggested-prompts"
          className="flex flex-wrap gap-2"
        >

          {suggestions.map((item, index) => (

            <button

              key={item}

              data-testid={`suggestion-${index + 1}`}

              disabled={loading}

              onClick={() => setQuestion(item)}

              className="
                rounded-full border border-indigo-100
                bg-indigo-50 px-4 py-2
                text-xs text-indigo-700
                transition hover:bg-indigo-100
                disabled:opacity-50
              "
            >

              {item}

            </button>

          ))}

        </div>

      </section>


      {/* ================================================== */}
      {/* SUBMITTED QUESTION                                 */}
      {/* ================================================== */}

      {submittedQuestion && (

        <div className="mb-6 rounded-xl border border-indigo-100 bg-indigo-50 p-5">

          <p className="mb-2 text-xs font-bold text-indigo-600">

            TEST QUESTION

          </p>

          <p
            data-testid="submitted-question"
            dir="auto"
            className="font-medium text-slate-800"
          >

            {submittedQuestion}

          </p>

        </div>

      )}


      {/* ================================================== */}
      {/* COMPARISON RESULTS                                 */}
      {/* ================================================== */}

      <div
        className={`grid gap-6 ${
          mode === 'compare'
            ? 'grid-cols-1 xl:grid-cols-2'
            : 'grid-cols-1'
        }`}
      >


        {/* ================================================= */}
        {/* STANDARD LLM                                      */}
        {/* ================================================= */}

        {mode !== 'rag' && (

          <section
            data-testid="llm-panel"
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >

            <div className="mb-6 flex items-center gap-3">

              <div className="rounded-xl bg-violet-100 p-3">

                <Bot
                  size={24}
                  className="text-violet-600"
                />

              </div>

              <div>

                <h2 className="text-lg font-semibold">

                  Standard LLM

                </h2>

                <p className="text-xs text-slate-500">

                  Without document retrieval

                </p>

              </div>

            </div>


            {/* LLM ERROR */}

            {llmError && (

              <div
                data-testid="llm-error"
                role="alert"
                className="flex items-center gap-3 rounded-lg bg-red-50 p-4 text-sm text-red-600"
              >

                <AlertTriangle size={18} />

                {llmError}

              </div>

            )}


            {/* LLM ANSWER */}

            {llmResponse ? (

              <>

                <div
                  data-testid="llm-answer"
                  dir="auto"
                  className="
                    min-h-36 whitespace-pre-wrap
                    break-words rounded-xl
                    bg-slate-50 p-5 text-sm
                    leading-7 text-slate-700
                  "
                >

                  <MarkdownResponse
                    content={llmResponse.answer}
                  />

                </div>


                {/* LLM PERFORMANCE */}

                <div className="mt-5 flex flex-wrap justify-between gap-3 text-xs text-slate-500">

                  <span data-testid="llm-model">

                    {llmResponse.model}

                  </span>

                  <span
                    data-testid="llm-response-time"
                    className="flex items-center gap-1"
                  >

                    <Clock3 size={14} />

                    {llmTime?.toFixed(3)}s

                  </span>

                </div>

              </>

            ) : !llmError && (

              <div
                data-testid="llm-placeholder"
                className="flex min-h-48 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-400"
              >

                {loading
                  ? 'Generating response...'
                  : 'Waiting for a question'}

              </div>

            )}

          </section>

        )}


        {/* ================================================= */}
        {/* RAG ASSISTANT                                     */}
        {/* ================================================= */}

        {mode !== 'llm' && (

          <section
            data-testid="rag-panel"
            className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm"
          >

            <div className="mb-6 flex items-center gap-3">

              <div className="rounded-xl bg-indigo-100 p-3">

                <Database
                  size={24}
                  className="text-indigo-600"
                />

              </div>

              <div>

                <h2 className="text-lg font-semibold">

                  RAG Assistant

                </h2>

                <p className="text-xs text-slate-500">

                  With banking knowledge base

                </p>

              </div>

            </div>


            {/* RAG ERROR */}

            {ragError && (

              <div
                data-testid="rag-error"
                role="alert"
                className="flex items-center gap-3 rounded-lg bg-red-50 p-4 text-sm text-red-600"
              >

                <AlertTriangle size={18} />

                {ragError}

              </div>

            )}


            {/* RAG ANSWER */}

            {ragResponse ? (

              <>

                <div
                  data-testid="rag-answer"
                  dir="auto"
                  className="
                    min-h-36 whitespace-pre-wrap
                    break-words rounded-xl
                    bg-indigo-50 p-5 text-sm
                    leading-7 text-slate-700
                  "
                >

                  <MarkdownResponse
                    content={ragResponse.answer}
                  />

                </div>


                {/* RAG MODEL AND RESPONSE TIME */}

                <div className="mt-5 flex flex-wrap justify-between gap-3 text-xs text-slate-500">

                  <span data-testid="rag-model">

                    {ragResponse.model}

                  </span>

                  <span
                    data-testid="rag-response-time"
                    className="flex items-center gap-1"
                  >

                    <Clock3 size={14} />

                    {ragTime?.toFixed(3)}s

                  </span>

                </div>


                {/* DOCUMENT SOURCES */}

                <h3 className="mb-3 mt-7 font-semibold">

                  Retrieved Sources

                </h3>

                <div
                  data-testid="rag-sources"
                  className="space-y-3"
                >

                  {ragResponse.sources.length === 0 && (

                    <p
                      data-testid="no-sources"
                      className="text-sm text-slate-500"
                    >

                      No documents retrieved.

                    </p>

                  )}

                  {ragResponse.sources.map(
                    (source, index) => (

                      <div

                        key={`${source.source}-${index}`}

                        data-testid={`rag-source-${index + 1}`}

                        className="
                          flex items-center justify-between
                          rounded-xl border
                          border-slate-200 p-4
                        "
                      >

                        <div className="flex items-center gap-2">

                          <FileText
                            size={18}
                            className="text-indigo-500"
                          />

                          <span
                            data-testid="source-name"
                            className="text-sm"
                          >

                            {source.source}

                          </span>

                        </div>

                        <span
                          data-testid="source-score"
                          className="
                            rounded-lg bg-indigo-50
                            px-3 py-1 text-xs
                            font-semibold text-indigo-700
                          "
                        >

                          {source.score.toFixed(4)}

                        </span>

                      </div>

                    )
                  )}

                </div>


                {/* PERFORMANCE METRICS */}

                <h3 className="mb-3 mt-7 font-semibold">

                  Performance Breakdown

                </h3>

                <div
                  data-testid="performance-breakdown"
                  className="grid grid-cols-2 gap-3"
                >

                  {[

                    {
                      id: 'initialization',
                      name: 'Initialization',
                      value: ragResponse.initialization_time,
                    },

                    {
                      id: 'retrieval',
                      name: 'Retrieval',
                      value: ragResponse.retrieval_time,
                    },

                    {
                      id: 'generation',
                      name: 'Generation',
                      value: ragResponse.generation_time,
                    },

                    {
                      id: 'api-processing',
                      name: 'API Processing',
                      value: ragResponse.response_time,
                    },

                  ].map((metric) => (

                    <div
                      key={metric.id}
                      className="rounded-xl bg-slate-50 p-4"
                    >

                      <p className="text-xs text-slate-500">

                        {metric.name}

                      </p>

                      <p
                        data-testid={`metric-${metric.id}`}
                        className="mt-2 text-lg font-bold text-indigo-600"
                      >

                        {metric.value.toFixed(3)}s

                      </p>

                    </div>

                  ))}

                </div>

              </>

            ) : !ragError && (

              <div
                data-testid="rag-placeholder"
                className="flex min-h-48 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-400"
              >

                {loading
                  ? 'Retrieving documents...'
                  : 'Waiting for a question'}

              </div>

            )}

          </section>

        )}

      </div>


      {/* ================================================== */}
      {/* COMPARISON SUMMARY                                 */}
      {/* ================================================== */}

      {mode === 'compare' && llmResponse && ragResponse && (

        <section
          data-testid="comparison-summary"
          className="mt-6 rounded-2xl border border-slate-200 bg-white p-6"
        >

          <div className="flex items-center gap-3">

            <GitCompareArrows
              className="text-indigo-600"
              size={23}
            />

            <h2 className="text-lg font-semibold">

              Comparison Summary

            </h2>

          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">

            <div className="rounded-xl bg-violet-50 p-5">

              <p className="text-sm text-violet-600">

                LLM Response Time

              </p>

              <p
                data-testid="comparison-llm-time"
                className="mt-2 text-2xl font-bold"
              >

                {llmTime?.toFixed(3)}s

              </p>

            </div>

            <div className="rounded-xl bg-indigo-50 p-5">

              <p className="text-sm text-indigo-600">

                RAG Response Time

              </p>

              <p
                data-testid="comparison-rag-time"
                className="mt-2 text-2xl font-bold"
              >

                {ragTime?.toFixed(3)}s

              </p>

            </div>

            <div className="rounded-xl bg-emerald-50 p-5">

              <p className="text-sm text-emerald-600">

                Retrieved Documents

              </p>

              <p
                data-testid="comparison-documents"
                className="mt-2 text-2xl font-bold"
              >

                {ragResponse.sources.length}

              </p>

            </div>

          </div>

        </section>

      )}

    </main>

  )

}