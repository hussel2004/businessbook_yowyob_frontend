import { cn } from '@/lib/utils/cn';

interface ListDetailProps {
    list: React.ReactNode;
    /** Élément ouvert ; sans lui, la liste reste seule à l'écran sur téléphone */
    detail: React.ReactNode | null;
    /** Invitation à choisir, affichée à droite sur grand écran */
    hint?: string | false;
}

/** Liste à gauche, élément ouvert à droite ; sur téléphone, l'un puis l'autre. */
export function ListDetail({ list, detail, hint }: ListDetailProps) {
    return (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
            <div className={cn('min-w-0 space-y-4', detail && 'hidden lg:block')}>{list}</div>
            <div className={cn('min-w-0 lg:sticky lg:top-20', !detail && 'hidden lg:block')}>
                {detail ?? (hint && <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{hint}</p>)}
            </div>
        </div>
    );
}
