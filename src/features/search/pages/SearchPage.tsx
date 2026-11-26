// The search page: a search box and the matching results.
import { useState } from 'react'
import { Search } from 'lucide-react'
import { useWorkspace } from '../../../shared/auth/session'
import { can } from '../../../shared/auth/permissions'
import { Page, PageTitle } from '../../../shared/components/Page'
import { LoadingState } from '../../../shared/components/LoadingState'
import { ErrorState } from '../../../shared/components/ErrorState'
import { EmptyState, EmptyText } from '../../../shared/components/EmptyState'
import { SearchForm } from '../components/SearchForm'
import { SearchResultCard } from '../components/SearchResultCard'
import { useSearch } from '../hooks/useSearch'

export function SearchPage() {
  const { identity } = useWorkspace()
  const [query, setQuery] = useState('')
  const results = useSearch(query)
  return (
    <Page>
      <PageTitle
        kicker="KNOWLEDGE"
        title="Knowledge search"
        description="Find relevant passages in your workspace documents."
      />
      <SearchForm
        onSearch={(next) => {
          if (next === query) void results.refetch()
          else setQuery(next)
        }}
      />
      {!query ? (
        <EmptyState icon={<Search />} title="Search your knowledge base">
          Enter a term to find matching sources and excerpts.
        </EmptyState>
      ) : results.isFetching ? (
        <LoadingState text="Searching documents…" />
      ) : results.isError ? (
        <ErrorState error={results.error} />
      ) : (
        <section>
          <h2>{results.data?.length || 0} results</h2>
          {results.data?.length ? (
            results.data.map((result, index) => (
              <SearchResultCard
                key={result.chunk_id + index}
                result={result}
                canOpen={can(identity, 'documents')}
              />
            ))
          ) : (
            <EmptyText>No matching passages. Try another keyword.</EmptyText>
          )}
        </section>
      )}
    </Page>
  )
}
