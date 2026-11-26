// Maps each URL to a page, and blocks pages the user isn't signed in for or isn't allowed to see.
import type { ReactNode } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import type { Capability } from '../shared/types/workspace'
import { useAuth, useWorkspace } from '../shared/auth/session'
import { RequireAuth, RequireCapability } from '../shared/auth/RequireAuth'
import { LoginPage } from '../shared/auth/LoginPage'
import { LoadingState } from '../shared/components/LoadingState'
import { Page, PageTitle } from '../shared/components/Page'
import { buttonClass } from '../shared/components/Button'
import { ChatProvider } from '../features/chat/ChatProvider'
import { ChatPage } from '../features/chat/pages/ChatPage'
import { HistoryPage } from '../features/conversations/pages/HistoryPage'
import { SearchPage } from '../features/search/pages/SearchPage'
import { DocumentsPage } from '../features/documents/pages/DocumentsPage'
import { DocumentDetailsPage } from '../features/documents/pages/DocumentDetailsPage'
import { ApprovalsPage } from '../features/approvals/pages/ApprovalsPage'
import { ApprovalPage } from '../features/approvals/pages/ApprovalPage'
import { AppLayout } from './layouts/AppLayout'
import { AuthLayout } from './layouts/AuthLayout'

function Shell() {
  // Remount chat state when the signed-in identity changes.
  const { identity } = useWorkspace()
  return (
    <ChatProvider key={identity.scope}>
      <AppLayout />
    </ChatProvider>
  )
}
function Guard({ cap, children }: { cap: Capability; children: ReactNode }) {
  return (
    <RequireCapability cap={cap} fallback={<Missing />}>
      {children}
    </RequireCapability>
  )
}
function Missing() {
  return (
    <Page>
      <PageTitle
        kicker="WORKSPACE"
        title="Page unavailable"
        description="This page is unavailable in your workspace."
      />
      <Link className={buttonClass('primary', 'self-start')} to="/chat">
        Open assistant
      </Link>
    </Page>
  )
}
function Callback() {
  const { loading, session } = useAuth()
  return loading ? (
    <LoadingState text="Completing sign-in…" />
  ) : (
    <Navigate to={session ? '/chat' : '/login'} replace />
  )
}

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/callback" element={<Callback />} />
      </Route>
      <Route
        element={
          <RequireAuth>
            <Shell />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/chat" replace />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/chat/:conversationId" element={<ChatPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route
          path="/search"
          element={
            <Guard cap="search">
              <SearchPage />
            </Guard>
          }
        />
        <Route
          path="/documents"
          element={
            <Guard cap="documents">
              <DocumentsPage />
            </Guard>
          }
        />
        <Route
          path="/documents/:documentId"
          element={
            <Guard cap="documents">
              <DocumentDetailsPage />
            </Guard>
          }
        />
        <Route
          path="/approvals"
          element={
            <Guard cap="approvals">
              <ApprovalsPage />
            </Guard>
          }
        />
        <Route
          path="/approvals/:approvalId"
          element={
            <Guard cap="approvals">
              <ApprovalPage />
            </Guard>
          }
        />
        <Route path="*" element={<Missing />} />
      </Route>
    </Routes>
  )
}
