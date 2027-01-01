import { AgentAccessOverlay } from "./AgentAccessOverlay"

export function ChatAccessFrame({ locked, bar = null, onGoToCatalogue, children }) {
  return (
    <>
      {bar}
      {locked ? (
        <div className="relative flex min-h-0 w-full flex-1 flex-col">
          <div
            aria-hidden="true"
            inert={true}
            className="pointer-events-none flex min-h-0 w-full flex-1 select-none flex-col opacity-70 blur-[5px]"
          >
            {children}
          </div>
          <AgentAccessOverlay onGoToCatalogue={onGoToCatalogue} />
        </div>
      ) : (
        children
      )}
    </>
  )
}
