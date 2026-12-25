'use client';

import { useEffect } from 'react';

/** Titre d'une page de l'espace connecté, repris dans l'onglet du navigateur, avec son action principale à droite. */
export function PageTitle({ title, description, action }: { title: string; description?: React.ReactNode; action?: React.ReactNode }) {
    useEffect(() => {
        document.title = `${title} | BusinessBook`;
    }, [title]);
    return (
        <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                {description && <p className="mt-1 max-w-2xl text-muted-foreground">{description}</p>}
            </div>
            {action}
        </div>
    );
}
