import { useTranslations } from 'next-intl';
import { HomeSection } from './home-section';

const STEPS = ['find', 'ask', 'follow', 'review'] as const;

/** Le parcours d'une demande, dans l'ordre où il se vit. */
export function StepsSection() {
    const t = useTranslations('home.steps');
    return (
        <HomeSection title={t('title')}>
            <ol className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
                {STEPS.map((step, i) => (
                    <li key={step} className="border-t-2 border-primary pt-4">
                        <h3 className="mb-1 font-semibold"><span className="mr-1 text-primary">{i + 1}.</span> {t(`${step}.title`)}</h3>
                        <p className="text-sm text-muted-foreground">{t(`${step}.text`)}</p>
                    </li>
                ))}
            </ol>
        </HomeSection>
    );
}
