import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Facebook, Instagram, Mail, MapPin, Phone, Twitter } from 'lucide-react';

import { Logo } from '@/components/layout/logo';
import type { Locale } from '@/i18n/config';
import { DEVELOPER_SPACE, isOtherProgram } from '@/lib/utils/links';
import { COMPANY, COMPANY_ADDRESS_LINE, getContactChannel, PHONE_NUMBERS, SOCIAL_LINKS } from '@/lib/legal';

const SOCIAL_ICONS = { Facebook, X: Twitter, Instagram } as const;

const COLUMNS = [
    ['navigation', [['home', '/'], ['searchLink', '/search'], ['map', '/map'], ['allCategories', '/categories'], ['promotions', '/promotions']]],
    ['legal', [['about', '/about'], ['terms', '/terms'], ['privacy', '/privacy'], ['cookies', '/cookies'], ['developers', DEVELOPER_SPACE]]],
] as const;

export function PublicFooter() {
    const t = useTranslations('footer');
    const locale = useLocale() as Locale;
    const email = getContactChannel('general').email;
    const link = 'transition-colors hover:text-primary';

    return (
        <footer className="border-t bg-muted/50 pb-8 pt-12 text-sm text-muted-foreground">
            <div className="container-wrapper">
                <div className="mb-10 grid gap-8 md:grid-cols-4">
                    <div className="space-y-4">
                        <Logo className="text-foreground" />
                        <p>{t('tagline')}</p>
                        <div className="flex gap-4">
                            {SOCIAL_LINKS.map((social) => {
                                const Icon = SOCIAL_ICONS[social.name];
                                return (
                                    <a key={social.name} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.name} className={link}>
                                        <Icon className="h-5 w-5" />
                                    </a>
                                );
                            })}
                        </div>
                    </div>
                    {COLUMNS.map(([title, links]) => (
                        <nav key={title} aria-label={t(title)}>
                            <h2 className="mb-4 font-semibold text-foreground">{t(title)}</h2>
                            <ul className="space-y-2">
                                {links.map(([label, href]) => {
                                    const Tag = isOtherProgram(href) ? 'a' : Link;
                                    return <li key={href}><Tag href={href} className={link}>{t(label)}</Tag></li>;
                                })}
                            </ul>
                        </nav>
                    ))}
                    <div>
                        <h2 className="mb-4 font-semibold text-foreground"><Link href="/contact" className={link}>{t('contact')}</Link></h2>
                        <ul className="space-y-3">
                            <li className="flex items-start gap-3">
                                <MapPin className="h-5 w-5 shrink-0 text-primary" aria-hidden /> {COMPANY_ADDRESS_LINE}, {COMPANY.address.country[locale]}
                            </li>
                            <li className="flex items-start gap-3">
                                <Phone className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                                <span className="flex flex-col">
                                    {PHONE_NUMBERS.map((phone) => <a key={phone.href} href={phone.href} className={link}>{phone.display}</a>)}
                                </span>
                            </li>
                            <li className="flex items-center gap-3">
                                <Mail className="h-5 w-5 shrink-0 text-primary" aria-hidden /> <a href={`mailto:${email}`} className={link}>{email}</a>
                            </li>
                        </ul>
                    </div>
                </div>
                <div className="border-t pt-8 text-center">
                    <p>&copy; {new Date().getFullYear()} {COMPANY.name}. {t('rights')}</p>
                    <p className="mt-1 text-xs">RCCM {COMPANY.rccm} · NIU {COMPANY.taxId}</p>
                </div>
            </div>
        </footer>
    );
}
