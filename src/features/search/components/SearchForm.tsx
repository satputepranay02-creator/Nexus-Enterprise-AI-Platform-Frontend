// The search box.
import { useState } from 'react'
import { Search } from 'lucide-react'
import { Button } from '../../../shared/components/Button'

export function SearchForm({ onSearch }: { onSearch: (query: string) => void }) {
  const [draft, setDraft] = useState('')
  return (
    <form
      className="flex items-center gap-3 rounded-xl border border-line bg-white py-[9px] pr-2.5 pl-[17px]"
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(draft.trim())
      }}
    >
      <Search size={20} />
      <input
        className="min-w-0 flex-1 bg-transparent leading-[2.1]"
        aria-label="Search documents"
        placeholder="Search documents by keyword…"
        maxLength={8000}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <Button variant="primary" type="submit" disabled={!draft.trim()}>
        Search
      </Button>
    </form>
  )
}
