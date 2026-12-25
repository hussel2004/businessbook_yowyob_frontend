import { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import { COMPANY, COMPANY_ADDRESS_LINE, CONTACT_CHANNELS, getContactChannel, PHONE_NUMBERS } from '@/lib/legal';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('contact');
    return { title: t('title'), description: t('text') };
}

/** Où joindre l'éditeur de la plateforme. Pour une entreprise, on passe par sa fiche. */
export default async function ContactPage() {
    const t = await getTranslations('contact');
    const locale = (await getLocale()) as Locale;
    const link = 'font-medium hover:text-primary hover:underline';
    const { email } = getContactChannel('general');
    const details = [
        { icon: Mail, label: t('email'), value: <a href={`mailto:${email}`} className={link}>{email}</a> },
        { icon: Phone, label: t('phone'), value: PHONE_NUMBERS.map((phone) => <a key={phone.href} href={phone.href} className={`block ${link}`}>{phone.display}</a>) },
        { icon: MapPin, label: t('address'), value: `${COMPANY_ADDRESS_LINE}, ${COMPANY.address.country[locale]}` },
        { icon: Clock, label: t('hours'), value: t('hoursValue') },
    ];
    return (
        <div className="container-wrapper max-w-4xl space-y-10 py-12">
            <div>
                <h1 className="text-3xl font-bold md:text-4xl">{t('title')}</h1>
                <p className="mt-2 max-w-2xl text-muted-foreground">{t('text')}</p>
            </div>
            <dl className="grid gap-4 sm:grid-cols-2">
                {details.map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-start gap-4 rounded-xl border bg-card p-5">
                        <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                        <div className="min-w-0 break-words">
                            <dt className="text-sm text-muted-foreground">{label}</dt>
                            <dd className="font-medium">{value}</dd>
                        </div>
                    </div>
                ))}
            </dl>
            <section className="space-y-4">
                <h2 className="text-xl font-semibold">{t('specific')}</h2>
                <ul className="divide-y rounded-xl border bg-card">
                    {CONTACT_CHANNELS.filter((channel) => channel.purpose !== 'general').map((channel) => (
                        <li key={channel.purpose} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 p-5">
                            <div className="min-w-0 flex-1 basis-64">
                                <p className="font-medium">{channel.label[locale]}</p>
                                <p className="text-sm text-muted-foreground">{channel.description[locale]}</p>
                            </div>
                            <a href={`mailto:${channel.email}`} className="text-sm font-medium text-primary hover:underline">{channel.email}</a>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}
