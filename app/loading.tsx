import { useTranslations } from 'next-intl';
import { Spinner } from '@/components/ui/spinner';

export default function Loading() {
    const t = useTranslations('common');
    return (
        <div role="status" className="flex min-h-[60vh] flex-1 items-center justify-center gap-3 text-muted-foreground">
            <Spinner aria-hidden /> {t('loading')}
        </div>
    );
}
