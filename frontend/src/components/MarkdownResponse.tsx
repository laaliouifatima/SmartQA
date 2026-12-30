import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface MarkdownResponseProps {
  content: string
}

export default function MarkdownResponse({
  content,
}: MarkdownResponseProps) {

  return (
    <div className="space-y-3 text-sm leading-7 text-slate-700">

      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{

          p: ({ children }) => (
            <p className="mb-3">
              {children}
            </p>
          ),

          strong: ({ children }) => (
            <strong className="font-semibold text-slate-900">
              {children}
            </strong>
          ),

          ul: ({ children }) => (
            <ul className="my-3 list-disc space-y-2 pl-6">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="my-3 list-decimal space-y-2 pl-6">
              {children}
            </ol>
          ),

          li: ({ children }) => (
            <li className="pl-1 marker:text-indigo-600">
              {children}
            </li>
          ),

          h2: ({ children }) => (
            <h2 className="mb-3 text-lg font-bold">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="mb-2 text-base font-semibold">
              {children}
            </h3>
          ),

          code: ({ children }) => (
            <code className="rounded bg-slate-200 px-2 py-1 text-xs">
              {children}
            </code>
          ),

          img: () => null,

        }}
      >
        {content}
      </ReactMarkdown>

    </div>
  )
}