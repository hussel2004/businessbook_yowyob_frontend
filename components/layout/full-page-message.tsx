/** Page entière pour dire une seule chose : introuvable, en panne, hors ligne. */
export function FullPageMessage({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
    return (
        <main className="flex min-h-[70vh] flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
            <p className="max-w-md text-muted-foreground">{text}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">{children}</div>
        </main>
    );
}
