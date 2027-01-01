import { useState } from "react"

export const MARKDOWN_COMPONENTS = {
  a: (props) => {
    const { node, ...rest } = props
    void node
    return <a {...rest} target="_blank" rel="noopener noreferrer" />
  },
  code: ({ node, className, style, ...rest }) => {
    void node
    const block = /language-/.test(className ?? "") || /\n/.test(String(rest.children ?? ""))
    return (
      <code
        {...rest}
        className={className}
        style={block ? { ...style, background: "transparent", padding: 0 } : style}
      />
    )
  },
  img: (props) => {
    const { node, ...rest } = props
    void node
    return <BotMarkdownImage {...rest} />
  },
}

function BotMarkdownImage({ src, alt, ...rest }) {
  const [failed, setFailed] = useState(false)
  if (failed || !src) return null
  return (
    <img
      {...rest}
      src={src}
      alt={alt ?? ""}
      onError={() => setFailed(true)}
      className="my-2 max-h-80 max-w-full rounded-lg object-contain"
    />
  )
}
