import { Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useFormat } from '@/lib/hooks/use-format';
import { cn } from '@/lib/utils/cn';

const STARS = [1, 2, 3, 4, 5];

/** Note sur cinq étoiles, à la demi-étoile près. */
export function StarRating({ rating, size = 'default', className }: { rating: number; size?: 'sm' | 'default'; className?: string }) {
    const t = useTranslations('reviews');
    const f = useFormat();
    const rounded = Math.round(rating * 2) / 2;
    const star = size === 'sm' ? 'h-3.5 w-3.5' : 'h-5 w-5';
    return (
        <span role="img" aria-label={t('stars', { rating: f.rating(rating) })} className={cn('inline-flex items-center gap-0.5', className)}>
            {STARS.map((value) => (
                <span key={value} className="relative" aria-hidden>
                    <Star className={cn(star, 'text-muted-foreground/40')} />
                    {rounded > value - 1 && (
                        <span className={cn('absolute inset-y-0 left-0 overflow-hidden', rounded >= value ? 'w-full' : 'w-1/2')}>
                            <Star className={cn(star, 'fill-yellow-400 text-yellow-400')} />
                        </span>
                    )}
                </span>
            ))}
        </span>
    );
}
