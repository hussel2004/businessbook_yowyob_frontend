import { type LucideIcon } from 'lucide-react';

/** Titre d'un écran de compte ; l'icône marque une étape franchie ou manquée. */
export function AuthHeading({ icon: Icon, title, children }: { icon?: LucideIcon; title: string; children?: React.ReactNode }) {
    return (
        <div className="mb-6 text-center">
            {Icon && <Icon className="mx-auto mb-4 h-10 w-10 text-primary" strokeWidth={1.5} aria-hidden />}
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {children && <div className="mt-2 text-muted-foreground">{children}</div>}
        </div>
    );
}
