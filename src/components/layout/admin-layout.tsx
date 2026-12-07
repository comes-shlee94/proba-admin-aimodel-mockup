import type { MouseEvent, ReactNode } from 'react';
import type { IconType } from 'react-icons';
import { FaBrain, FaBuilding, FaClipboardList, FaCreditCard, FaUsers } from 'react-icons/fa';
import { LuChevronLeft } from 'react-icons/lu';
import { cn } from '../../lib/cn';
import { toast } from '../../stores/toast-store';

interface NavItem {
  href: string;
  label: string;
  icon: IconType;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/admin/organizations', label: '조직 관리', icon: FaBuilding },
  { href: '/admin/users', label: '사용자 관리', icon: FaUsers },
  { href: '/admin/models', label: 'AI 모델', icon: FaBrain },
  { href: '/admin/billing', label: '사용량·과금', icon: FaCreditCard },
  { href: '/admin/audit-logs', label: '감사 로그', icon: FaClipboardList },
];

const ACTIVE_HREF = '/admin/models';

/** The mockup only implements the AI model page; other links explain that instead of navigating. */
function outOfScope(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
  toast('목업에서는 AI 모델 화면만 제공됩니다.', 'info');
}

function AdminSidebar() {
  return (
    <aside className="flex h-full w-56 shrink-0 flex-col text-white/70">
      <div className="shrink-0 py-2 pl-4">
        <img alt="PROBA" className="h-12 w-auto" src={`${import.meta.env.BASE_URL}images/logo/proba-logo.png`} />
      </div>
      <nav aria-label="관리자 콘솔" className="scrollbar-brand min-h-0 flex-1 overflow-y-auto pr-3 pb-4">
        <div className="mb-1 pl-4">
          <p className="pt-4 pb-2 text-[13px] font-medium tracking-wide text-line">관리자 콘솔</p>
          <ul className="space-y-0.5">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = href === ACTIVE_HREF;
              return (
                <li key={href}>
                  <a
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    onClick={active ? (event) => event.preventDefault() : outOfScope}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                      active ? 'lnb-active bg-white/10 font-medium text-white' : 'text-white/60 hover:bg-white/5 hover:text-white',
                    )}
                  >
                    <Icon aria-hidden className={cn('size-4.5 shrink-0', active ? 'text-white' : 'text-white/60')} />
                    <span className="truncate">{label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </aside>
  );
}

interface AdminLayoutProps {
  title: string;
  description: string;
  icon: IconType;
  children: ReactNode;
}

export function AdminLayout({ title, description, icon: Icon, children }: AdminLayoutProps) {
  return (
    <div className="admin flex h-screen min-w-[1180px] bg-admin-gradient py-3 pr-3">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-canvas shadow-lg">
        <header className="flex h-14 shrink-0 items-center justify-end border-b border-line bg-canvas px-4">
          <a
            href="/lqa/dashboard"
            onClick={outOfScope}
            className="flex items-center gap-1 rounded-lg bg-admin py-2 pr-3 pl-2 text-[13px] font-medium text-white transition-opacity hover:opacity-90"
          >
            <LuChevronLeft aria-hidden className="size-4" />
            워크스페이스로 돌아가기
          </a>
        </header>
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="flex items-center gap-3 px-5 py-[10px]">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-admin text-white">
              <Icon aria-hidden className="size-5" />
            </span>
            <div className="min-w-0">
              <h1 className="text-[15px] font-semibold text-black">{title}</h1>
              <p className="truncate text-xs text-subtle">{description}</p>
            </div>
          </div>
          <main className="scrollbar-brand flex flex-1 flex-col overflow-auto px-5 pt-2 pb-5">{children}</main>
        </div>
      </div>
    </div>
  );
}
