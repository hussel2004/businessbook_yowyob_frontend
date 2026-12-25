import Link from 'next/link';
import { cn } from '@/lib/utils/cn';

interface StatTileProps {
    label: string;
    /** Absent tant que le chiffre n'est pas connu */
    value?: string;
    /** Page qui détaille ce chiffre */
    href?: string;
    /** Attend une action de la personne */
    highlight?: boolean;
}

/** Un chiffre et ce qu'il mesure. */
export function StatTile({ label, value, href, highlight }: StatTileProps) {
    const className = cn('block rounded-xl border bg-card p-4', highlight && 'border-secondary', href && 'transition-colors hover:border-primary/50');
    const content = (
        <>
            <span className="block text-sm text-muted-foreground">{label}</span>
            <span className="mt-1 block text-2xl font-semibold">{value ?? '–'}</span>
        </>
    );
    return href ? <Link href={href} className={className}>{content}</Link> : <div className={className}>{content}</div>;
}
