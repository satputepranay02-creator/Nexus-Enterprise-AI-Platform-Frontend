// The frame around every signed-in page: sidebar menu, top bar, help and account dialogs.
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  BookOpen,
  ChevronRight,
  ChevronsUpDown,
  CircleHelp,
  Clock3,
  Command,
  FolderClosed,
  Layers3,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  SquarePen,
  X,
} from 'lucide-react'
import { Dialog, DialogActions } from '../../shared/components/Dialog'
import { Brand } from '../../shared/components/Brand'
import { Button } from '../../shared/components/Button'
import { overline } from '../../shared/components/Page'
import { useWorkspace, useAuth } from '../../shared/auth/session'
import { can } from '../../shared/auth/permissions'
import { metric } from '../../shared/api/client'
import { useSendMessage } from '../../features/chat/hooks/useSendMessage'
import { ConversationSidebar } from '../../features/conversations'

const newChatButton =
  'flex min-h-10 w-full items-center gap-2 rounded-lg bg-accent px-3 py-[9px] text-[0.89rem] font-[650] text-[#22351f] hover:brightness-96 [&>svg:last-child]:ml-auto [&>svg:last-child]:opacity-65'

const layoutGrid =
  'grid min-h-screen grid-cols-[252px_minmax(0,1fr)] max-lg:grid-cols-[218px_minmax(0,1fr)] max-md:block 2xl:grid-cols-[270px_minmax(0,1fr)]'

const mobileMenu =
  'fixed inset-y-0 left-0 m-0 hidden h-dvh max-h-dvh w-[min(84vw,296px)] flex-col border-0 bg-night p-0 text-white backdrop:bg-[#14221970] max-md:open:flex'

const topBar =
  'flex h-[66px] items-center gap-3 border-b border-line bg-[#fcfdf9] px-[clamp(24px,3.4vw,59px)] max-lg:h-[60px] max-md:px-[18px] max-sm:gap-[5px] max-sm:px-[9px]'

const statusBadge =
  'ml-auto flex items-center gap-[7px] rounded-[20px] border border-[#d9e5d0] bg-[#eef4e8] px-2.5 py-1 text-xs text-[#4c6742] max-sm:px-[7px] max-sm:py-[3px] max-sm:text-[0.68rem]'

const links = [
  { path: '/chat', label: 'Assistant', icon: Sparkles },
  { path: '/search', label: 'Knowledge search', icon: Search, cap: 'search' },
  { path: '/documents', label: 'Documents', icon: FolderClosed, cap: 'documents' },
  { path: '/approvals', label: 'Approvals', icon: ShieldCheck, cap: 'approvals' },
] as const

const sideButton =
  'flex w-full items-center justify-start gap-2 text-left text-[0.87rem] font-[550] text-[#d5dfd2] hover:bg-[#2b382c]'
const guideRow = 'flex items-start gap-2.5 [&>svg]:mt-[3px] [&>svg]:w-[17px]'

export function AppLayout() {
  const { identity } = useWorkspace()
  const { logout } = useAuth()
  const chat = useSendMessage()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobile, setMobile] = useState(false)
  const [help, setHelp] = useState(false)
  const [account, setAccount] = useState(false)
  const mobileRef = useRef<HTMLDialogElement>(null)
  const main = useRef<HTMLElement>(null)
  const current =
    links.find((link) => location.pathname === link.path || location.pathname.startsWith(link.path + '/'))?.label ||
    (location.pathname === '/history' ? 'Conversation history' : 'Workspace')
  useEffect(() => {
    document.title = current + ' · Nexus'
    const start = performance.now()
    const frame = requestAnimationFrame(() =>
      metric(
        'navigation.' + (links.find((link) => link.label === current)?.path.slice(1) || 'other'),
        200,
        performance.now() - start,
      ),
    )
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    return () => cancelAnimationFrame(frame)
  }, [current, location.pathname])
  useEffect(() => {
    if (mobile) {
      mobileRef.current?.showModal()
    } else mobileRef.current?.close()
  }, [mobile])
  const close = () => setMobile(false)
  function newChat() {
    close()
    if (chat.active !== '') {
      chat.edit('', '')
      chat.reset('')
    }
    navigate('/chat')
    requestAnimationFrame(() => document.getElementById('composer')?.focus())
  }
  function sidebar() {
    return (
      <>
        <div className="flex h-[76px] shrink-0 items-center justify-between px-[23px] max-md:h-[65px]">
          <Link to="/chat" aria-label="Nexus home" onClick={close}>
            <Brand />
          </Link>
          <button
            className="hidden p-[0.4rem] text-white max-md:inline-flex"
            aria-label="Close navigation"
            onClick={close}
          >
            <X size={19} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-2.5 max-lg:px-3">
          <button
            className={newChatButton}
            onClick={newChat}
          >
            <Plus size={18} />
            New conversation
            <SquarePen size={15} />
          </button>
          <p className={overline + ' mx-2.5 mt-[30px] mb-3 text-[#a2b09f]'}>WORKSPACE</p>
          <nav aria-label="Workspace navigation">
            {links
              .filter((link) => !('cap' in link) || can(identity, link.cap))
              .map((link) => (
                <NavLink
                  className={({ isActive }) =>
                    'my-0.5 flex items-center gap-3 rounded-[7px] px-3 py-2.5 text-[0.91rem] font-medium hover:bg-[#2b382c] ' +
                    (isActive
                      ? 'bg-[#344333] text-[#e1f4d0] [&>svg]:text-accent'
                      : 'text-[#cbd6c8] [&>svg]:text-[#b4c2af]')
                  }
                  to={link.path}
                  key={link.path}
                  onClick={close}
                >
                  <link.icon size={18} />
                  {link.label}
                </NavLink>
              ))}
          </nav>
          <ConversationSidebar onNavigate={close} />
        </div>
        <div className="px-4 pt-3 pb-[15px] max-lg:px-3">
          <button
            className={sideButton + ' rounded-lg px-2.5 py-[11px]'}
            onClick={() => {
              close()
              setHelp(true)
            }}
          >
            <CircleHelp size={17} />
            Workspace guide
          </button>
          <button
            className={sideButton + ' mt-2 gap-[11px] border-t border-[#39443b] px-0.5 pt-4'}
            onClick={() => {
              close()
              setAccount(true)
            }}
          >
            <span className="grid size-9 place-items-center rounded-full bg-[#dce8c4] text-[0.82rem] font-[650] text-[#354c31]">
              {identity.name
                .split(' ')
                .map((word) => word[0])
                .slice(0, 2)
                .join('')}
            </span>
            <span>
              <strong className="block text-[0.88rem]">{identity.name}</strong>
              <small className="text-[0.77rem] font-normal text-[#b3c0b1]">Workspace member</small>
            </span>
            <ChevronsUpDown size={14} className="ml-auto" />
          </button>
        </div>
      </>
    )
  }
  return (
    <div className={layoutGrid}>
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-[5px] focus:left-[5px] focus:z-[8] focus:bg-white focus:p-2"
        href="#main"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 flex h-dvh min-h-[360px] flex-col bg-night text-[#e9ede5] max-md:hidden">
        {sidebar()}
      </aside>
      <dialog
        ref={mobileRef}
        className={mobileMenu}
        aria-label="Navigation"
        onCancel={() => setMobile(false)}
      >
        {mobile && sidebar()}
      </dialog>
      <div className="min-w-0">
        <header className={topBar}>
          <button
            className="hidden p-[0.4rem] text-ink max-md:inline-flex"
            aria-label="Open navigation"
            onClick={() => setMobile(true)}
          >
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2.5 text-[0.86rem] text-[#626e5e] max-sm:gap-[5px] max-sm:text-[0.8rem]">
            <Layers3 size={17} />
            <span>Workspace</span>
            <ChevronRight size={13} />
            <strong className="font-semibold text-[#2c392a]">{current}</strong>
          </div>
          <span className={statusBadge}>
            <i className="size-1.5 rounded-full bg-[#618d48]" />
            {identity.demo ? 'Demo workspace' : 'Connected'}
          </span>
        </header>
        <main id="main" ref={main} tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      {help && (
        <Dialog title="Workspace guide" onClose={() => setHelp(false)}>
          <p className={guideRow}>
            <BookOpen />
            Ask the assistant a question and expand its sources to inspect the evidence.
          </p>
          <p className={guideRow}>
            <Command />
            Press Enter to send a message. Use Shift + Enter for a new line.
          </p>
          <p className={guideRow}>
            <Clock3 />
            Reopen recent conversations from the sidebar.
          </p>
          {identity.demo && (
            <p className={guideRow}>
              <Activity />
              This demo keeps sample conversations and uploaded files in memory. Reloading resets
              the workspace.
            </p>
          )}
        </Dialog>
      )}
      {account && (
        <Dialog title="Your account" onClose={() => setAccount(false)}>
          <p>
            <strong className="text-ink">{identity.name}</strong>
          </p>
          <p>{identity.demo ? 'Demo workspace' : 'Enterprise workspace'}</p>
          <DialogActions>
            <Button onClick={logout}>
              <LogOut size={16} />
              Sign out
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </div>
  )
}
