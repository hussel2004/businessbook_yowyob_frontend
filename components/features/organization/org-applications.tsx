'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { AppWindow, ExternalLink } from 'lucide-react';
import { getApplications } from '@/lib/api/activity';
import { getAssetUrl } from '@/lib/api/endpoints';
import { safeExternalUrl } from '@/lib/utils/links';

/** Applications que l'entreprise a construites avec Business Core et choisi de montrer. */
export function OrgApplications({ organizationId }: { organizationId: string }) {
    const t = useTranslations('business');
    const { data: applications = [] } = useQuery({
        queryKey: ['applications', organizationId],
        queryFn: () => getApplications(organizationId),
        staleTime: 5 * 60_000,
    });
    if (applications.length === 0) return null;

    return (
        <section className="space-y-4">
            <div>
                <h3 className="text-lg font-semibold">{t('ourApplications')}</h3>
                <p className="text-sm text-muted-foreground">{t('ourApplicationsText')}</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
                {applications.map((app) => {
                    const url = safeExternalUrl(app.url);
                    const logo = app.logoUrl?.startsWith('/') ? getAssetUrl(app.logoUrl) : safeExternalUrl(app.logoUrl);
                    return (
                        <article key={app.id} className="flex gap-4 rounded-xl border bg-card p-4">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary">
                                {logo
                                    // eslint-disable-next-line @next/next/no-img-element
                                    ? <img src={logo} alt="" className="h-full w-full object-cover" />
                                    : <AppWindow className="h-6 w-6" aria-hidden />}
                            </span>
                            <div className="min-w-0 space-y-1 text-sm">
                                <h4 className="text-base font-semibold">{app.name}</h4>
                                {app.description && <p className="text-muted-foreground">{app.description}</p>}
                                {url && (
                                    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                                        {t('openApplication')} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                                    </a>
                                )}
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
