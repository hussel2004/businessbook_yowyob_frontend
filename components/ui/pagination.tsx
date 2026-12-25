'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from './button';

interface PaginationProps {
    /** À partir de 1 */
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
}

/** La première, la dernière, la page ouverte et ses voisines ; null là où des pages sont sautées. */
export function visiblePages(current: number, total: number): (number | null)[] {
    const kept = Array.from({ length: total }, (_, i) => i + 1).filter((p) => p === 1 || p === total || Math.abs(p - current) <= 1);
    return kept.flatMap((page, i) => {
        const skipped = page - (kept[i - 1] ?? 0) - 1;
        return skipped === 0 ? [page] : [skipped === 1 ? page - 1 : null, page];
    });
}

export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
    const t = useTranslations('common');
    if (totalPages <= 1) return null;
    return (
        <nav aria-label={t('pages')} className="flex flex-wrap items-center justify-center gap-1">
            <Button variant="outline" size="icon" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage <= 1} aria-label={t('previous')}>
                <ChevronLeft className="h-4 w-4" />
            </Button>
            {visiblePages(currentPage, totalPages).map((page, i) => (page === null
                ? <span key={`gap-${i}`} className="w-8 text-center text-muted-foreground" aria-hidden>…</span>
                : (
                    <Button
                        key={page}
                        variant={page === currentPage ? 'default' : 'outline'}
                        size="icon"
                        onClick={() => onPageChange(page)}
                        aria-label={t('page', { page })}
                        aria-current={page === currentPage ? 'page' : undefined}
                    >
                        {page}
                    </Button>
                )
            ))}
            <Button variant="outline" size="icon" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= totalPages} aria-label={t('next')}>
                <ChevronRight className="h-4 w-4" />
            </Button>
        </nav>
    );
}
