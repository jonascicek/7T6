import React from 'react'
import ReactMarkdown from 'react-markdown'

export default function ProductDescription({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={`break-words [&_p]:whitespace-pre-line [&_li]:whitespace-pre-line [&_ul]:list-disc [&_ul]:pl-5 ${className}`}>
      <ReactMarkdown allowedElements={['p', 'strong', 'ul', 'li']} unwrapDisallowed>
        {text}
      </ReactMarkdown>
    </div>
  )
}
