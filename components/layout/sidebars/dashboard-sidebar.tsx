'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import {
    ArrowLeft,
    BarChart3,
    Blocks,
    Briefcase,
    ChevronLeft,
    ClipboardList,
    Code2,
    ExternalLink,
    Flag,
    FolderTree,
    Heart,
    Image as ImageIcon,
    Info,
    LayoutDashboard,
    Lightbulb,
    LogOut,
    MapPin,
    Megaphone,
    MessageSquare,
    PenTool,
    Rocket,
    UserRound,
    Share2,
    ShieldAlert,
    ShieldCheck,
    Star,
    Store,
    Tags,
    Tv,
    Users,
    type LucideIcon,
} from 'lucide-react';

import { useUIStore } from '@/lib/stores/ui-store';
import { selectIsAdmin, useAuthStore } from '@/lib/auth/auth-store';
import { useLogout } from '@/lib/auth/use-logout';
import { useAdminStats } from '@/lib/hooks/use-admin-stats';
import { useCurrentOrganization, useMyOrganizations } from '@/lib/hooks/use-my-organizations';
import { getOrderSummary } from '@/lib/api/orders';
import { getUnreadMessageCount } from '@/lib/api/inquiries';
import { getAssetUrl } from '@/lib/api/endpoints';
import { cn } from '@/lib/utils/cn';
import { DEVELOPER_SPACE, isOtherProgram } from '@/lib/utils/links';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/layout/logo';

interface NavItem {
    title: string;
    href: string;
    icon: LucideIcon;
    exact?: boolean;
    /** Nombre de choses qui attendent la personne */
    count?: number;
}

interface NavGroup {
    title?: string;
    items: NavItem[];
}

function NavLink({ item, collapsed, active, onNavigate }: {
    item: NavItem; collapsed: boolean; active: boolean; onNavigate: () => void;
}) {
    const Tag = isOtherProgram(item.href) ? 'a' : Link;
    return (
        <Tag
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.title : undefined}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                collapsed && 'justify-center px-2'
            )}
        >
            <item.icon className="h-5 w-5 shrink-0" aria-hidden />
            <span className={cn('truncate', collapsed && 'sr-only')}>{item.title}</span>
            {!!item.count && (
                <span
                    className={cn(
                        'rounded-full bg-secondary px-1.5 text-xs font-semibold tabular-nums text-secondary-foreground',
                        collapsed ? 'absolute -right-0.5 -top-0.5' : 'ml-auto'
                    )}
                >
                    {item.count > 99 ? '99+' : item.count}
                </span>
            )}
        </Tag>
    );
}

/**
 * Menu de gauche. Dans l'espace d'une entreprise il devient celui de cette entreprise, réduit à ce que mon rôle
 * permet, et dans l'administration celui de la plateforme ; ailleurs c'est mon espace personnel, le même pour un
 * client et pour un commerçant.
 */
export function DashboardSidebar() {
    const pathname = usePathname();
    const t = useTranslations('sidebar');
    const tOrg = useTranslations('orgNav');
    const tAdmin = useTranslations('admin');
    const { sidebarCollapsed: collapsed, toggleSidebarCollapsed, mobileNavOpen, closeMobileUI } = useUIStore();
    const isAdmin = useAuthStore(selectIsAdmin);
    const logout = useLogout();
    const { data: organizations = [] } = useMyOrganizations();
    const { slug, organization, canAnswer, canEdit } = useCurrentOrganization();

    const { data: summary } = useQuery({
        queryKey: ['order-summary', organization?.id],
        queryFn: () => getOrderSummary(organization!.id),
        enabled: !!organization && canAnswer,
        refetchInterval: 60_000,
    });
    const { data: unread } = useQuery({
        queryKey: ['unread-messages', organization?.id],
        queryFn: () => getUnreadMessageCount(organization!.id),
        enabled: !!organization && canAnswer,
        refetchInterval: 60_000,
    });

    const inAdmin = isAdmin && pathname.startsWith('/admin');
    const { data: stats } = useAdminStats(inAdmin);
    const administration: NavGroup[] = [
        {
            items: [
                { title: tAdmin('overview'), href: '/admin', icon: LayoutDashboard, exact: true },
                { title: tAdmin('documents.title'), href: '/admin/verifications', icon: ShieldCheck, count: stats?.pendingVerifications },
                { title: tAdmin('reports.title'), href: '/admin/reports', icon: Flag, count: stats?.pendingReports },
            ],
        },
        {
            items: [
                { title: tAdmin('accounts.title'), href: '/admin/users', icon: Users },
                { title: tAdmin('businesses.title'), href: '/admin/organizations', icon: Store },
                { title: tAdmin('categories.title'), href: '/admin/categories', icon: FolderTree },
            ],
        },
        { items: [{ title: tAdmin('engine'), href: `${DEVELOPER_SPACE}/admin`, icon: Blocks }] },
    ];

    const personal: NavGroup[] = [{
        items: [
            { title: t('overview'), href: '/dashboard', icon: LayoutDashboard },
            { title: t('myOrders'), href: '/orders', icon: ClipboardList },
            { title: t('messages'), href: '/inquiries', icon: MessageSquare },
            { title: t('favorites'), href: '/favorites', icon: Heart },
            ...(organizations.length > 0 ? [{ title: t('myBusinesses'), href: '/organizations', icon: Briefcase }] : []),
            { title: t('profile'), href: '/profile', icon: UserRound },
        ],
    }];
    if (isAdmin) personal.push({ items: [{ title: t('administration'), href: '/admin', icon: ShieldAlert }] });

    const base = `/organizations/${slug}`;
    const business: NavGroup[] = [
        {
            items: [
                { title: tOrg('overview'), href: base, icon: LayoutDashboard, exact: true },
                { title: tOrg('orders'), href: `${base}/orders`, icon: ClipboardList, count: summary?.toHandle },
                { title: tOrg('messages'), href: `${base}/inquiries`, icon: MessageSquare, count: unread },
            ],
        },
        ...(canEdit ? [
            {
                title: tOrg('groupSell'),
                items: [
                    { title: tOrg('services'), href: `${base}/services`, icon: Tags },
                    { title: tOrg('activity'), href: `${base}/activity`, icon: Store },
                    { title: tOrg('promotions'), href: `${base}/promotions`, icon: Megaphone },
                ],
            },
            {
                title: tOrg('groupProfile'),
                items: [
                    { title: tOrg('info'), href: `${base}/edit`, icon: Info },
                    { title: tOrg('branches'), href: `${base}/branches`, icon: MapPin },
                    { title: tOrg('gallery'), href: `${base}/gallery`, icon: ImageIcon },
                    { title: tOrg('social'), href: `${base}/social`, icon: Share2 },
                    { title: tOrg('posts'), href: `${base}/posts`, icon: PenTool },
                    { title: tOrg('verification'), href: `${base}/verification`, icon: ShieldCheck },
                ],
            },
            {
                title: tOrg('groupAudience'),
                items: [
                    { title: tOrg('reviews'), href: `${base}/reviews`, icon: Star },
                    { title: tOrg('suggestions'), href: `${base}/suggestions`, icon: Lightbulb },
                    { title: tOrg('analytics'), href: `${base}/analytics`, icon: BarChart3 },
                    { title: tOrg('boost'), href: `${base}/boost`, icon: Rocket },
                    { title: tOrg('ads'), href: `${base}/ads`, icon: Tv },
                ],
            },
        ] : []),
        { title: canEdit ? tOrg('groupTeam') : undefined, items: [{ title: tOrg('team'), href: `${base}/team`, icon: Users }] },
    ];

    const groups = slug ? business : inAdmin ? administration : personal;

    return (
        <aside
            className={cn(
                'fixed inset-y-0 left-0 z-40 flex flex-col border-r bg-background transition-all duration-300',
                collapsed ? 'w-[70px]' : 'w-64',
                mobileNavOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
            )}
        >
            <div className={cn('flex h-16 shrink-0 items-center border-b px-4', collapsed ? 'justify-center' : 'justify-between')}>
                <Logo iconOnly={collapsed} />
                {!collapsed && (
                    <Button variant="ghost" size="sm" className="hidden md:flex" onClick={toggleSidebarCollapsed} aria-label={t('collapse')}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                )}
            </div>

            <nav className="flex-1 space-y-5 overflow-y-auto px-2 py-4" aria-label={slug ? organization?.longName ?? t('myBusinesses') : inAdmin ? t('administration') : t('mySpace')}>
                {(slug || inAdmin) && (
                    <div className="space-y-2">
                        <NavLink
                            item={{ title: t('mySpace'), href: '/dashboard', icon: ArrowLeft }}
                            collapsed={collapsed} active={false} onNavigate={closeMobileUI}
                        />
                        {organization && (
                            <Link
                                href={`/business/${organization.slug}`}
                                target="_blank"
                                title={tOrg('viewPublicPage')}
                                className={cn('flex items-center gap-3 rounded-lg border bg-card p-2 transition-colors hover:border-primary/50', collapsed && 'justify-center border-0 p-0')}
                            >
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-primary/10 text-sm font-bold text-primary">
                                    {organization.logoUrl
                                        // eslint-disable-next-line @next/next/no-img-element
                                        ? <img src={getAssetUrl(organization.logoUrl)} alt="" className="h-full w-full object-cover" />
                                        : organization.longName.charAt(0)}
                                </span>
                                {!collapsed && (
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-semibold">{organization.longName}</span>
                                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                            {tOrg('viewPublicPage')} <ExternalLink className="h-3 w-3" aria-hidden />
                                        </span>
                                    </span>
                                )}
                            </Link>
                        )}
                    </div>
                )}
                {groups.map((group, i) => (
                    <div key={group.title ?? i} className="space-y-1">
                        {group.title && !collapsed && (
                            <p className="px-3 pb-1 text-xs font-semibold text-muted-foreground/80">{group.title}</p>
                        )}
                        {group.items.map((item) => (
                            <NavLink
                                key={item.href}
                                item={item}
                                collapsed={collapsed}
                                active={item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)}
                                onNavigate={closeMobileUI}
                            />
                        ))}
                    </div>
                ))}
            </nav>

            <div className="space-y-1 border-t p-2">
                <NavLink
                    item={{ title: t('developerSpace'), href: `${DEVELOPER_SPACE}/console`, icon: Code2 }}
                    collapsed={collapsed} active={false} onNavigate={closeMobileUI}
                />
                {/* Yowyob Link, application de mise en avant de l'écosystème */}
                <a
                    href="https://link-dev.yowyob.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    title={t('yowyobLink')}
                    className={cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground', collapsed && 'justify-center px-2')}
                >
                    <ExternalLink className="h-5 w-5 shrink-0" aria-hidden />
                    <span className={cn(collapsed && 'sr-only')}>{t('yowyobLink')}</span>
                </a>
                <button
                    type="button"
                    onClick={() => logout()}
                    title={t('logout')}
                    className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive', collapsed && 'justify-center px-2')}
                >
                    <LogOut className="h-5 w-5 shrink-0" aria-hidden />
                    <span className={cn(collapsed && 'sr-only')}>{t('logout')}</span>
                </button>
            </div>
        </aside>
    );
}
