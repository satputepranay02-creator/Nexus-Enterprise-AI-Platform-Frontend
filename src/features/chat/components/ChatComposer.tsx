// The message box with the Send / Stop button.
import { useState, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { Library, CornerDownLeft, Square, ArrowUp } from 'lucide-react'
import { useWorkspace } from '../../../shared/auth/session'
import { can } from '../../../shared/auth/permissions'
import { Dialog } from '../../../shared/components/Dialog'
import { buttonClass } from '../../../shared/components/Button'
import { useSendMessage } from '../hooks/useSendMessage'

const composerBox =
  'grid gap-2 rounded-[14px] border border-[#cdd5c7] bg-white px-[18px] pt-4 pb-[13px] shadow-[0_3px_8px_#26382206] focus-within:border-[#87a371] focus-within:shadow-[0_0_0_2px_#89aa711b] max-sm:p-3'

const composerInput =
  'h-11 max-h-[200px] min-h-11 w-full resize-y bg-transparent px-0.5 py-px leading-normal text-ink outline-none placeholder:text-[#697366] focus-visible:outline-none'

const knowledgeButton =
  'flex items-center gap-2 rounded-md border border-[#dce4d5] bg-[#f3f6ef] px-[9px] py-[5px] text-[0.8rem] font-[550] text-[#455b41] hover:brightness-96'

const send =
  'inline-flex size-[35px] items-center justify-center rounded-lg border border-[#b3d88a] bg-accent text-[#203921] hover:enabled:brightness-96 disabled:border-[#cde0b5] disabled:bg-[#d8eac1] disabled:text-[#5d704e]'

export function ChatComposer({
  id,
  input,
}: {
  id: string
  input: RefObject<HTMLTextAreaElement | null>
}) {
  const state = useSendMessage()
  const { identity } = useWorkspace()
  const [knowledge, setKnowledge] = useState(false)
  const draft = state.drafts[id] || ''
  const pending = state.active === id
  const failure = state.failures[id]
  return (
    <>
      <form
        className={composerBox}
        onSubmit={(event) => {
          event.preventDefault()
          void state.send(id, draft)
        }}
      >
        <label className="sr-only" htmlFor="composer">
          Ask Nexus
        </label>
        <textarea
          ref={input}
          id="composer"
          className={composerInput}
          placeholder="Ask a question about your workspace…"
          maxLength={32000}
          value={draft}
          disabled={pending}
          onChange={(event) => state.edit(id, event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              void state.send(id, draft)
            }
          }}
        />
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            className={knowledgeButton}
            onClick={() => setKnowledge(true)}
          >
            <Library size={15} />
            Workspace knowledge
          </button>
          <div className="flex items-center gap-[15px]">
            <span className="flex items-center gap-[5px] font-mono text-xs text-[#626a60] max-sm:hidden">
              <CornerDownLeft size={13} /> Enter to send
            </span>
            {pending ? (
              <button
                type="button"
                className={send}
                key="cancel"
                aria-label="Cancel request"
                onClick={(event) => {
                  event.preventDefault()
                  state.cancel()
                }}
              >
                <Square size={16} />
              </button>
            ) : (
              <button
                className={send}
                key="send"
                type="submit"
                aria-label="Send message"
                disabled={!draft.trim() || state.active !== null || failure?.uncertain}
              >
                <ArrowUp size={20} />
              </button>
            )}
          </div>
        </div>
        {draft.length > 31000 && <small>{32000 - draft.length} characters remaining</small>}
      </form>
      {knowledge && (
        <Dialog title="Workspace knowledge" onClose={() => setKnowledge(false)}>
          <p>
            {identity.demo
              ? 'The demo workspace includes sample policy, product, onboarding, and security documents.'
              : 'Nexus uses sources made available by your organization. Answers can include citations to the documents used.'}
          </p>
          {can(identity, 'documents') && (
            <Link className={buttonClass('primary')} to="/documents">
              Browse documents
            </Link>
          )}
        </Dialog>
      )}
    </>
  )
}
