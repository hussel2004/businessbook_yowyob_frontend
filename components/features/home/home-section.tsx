import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

interface HomeSectionProps {
    title: string;
    text?: string;
    /** Page qui montre tout */
    link?: { href: string; label: string };
    children: React.ReactNode;
}

/** Bloc de l'accueil : un titre, une phrase, et le lien vers la suite. */
export function HomeSection({ title, text, link, children }: HomeSectionProps) {
    return (
        <section className="container-wrapper space-y-6 py-10 md:py-14">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>
                    {text && <p className="mt-1 text-muted-foreground">{text}</p>}
                </div>
                {link && (
                    <Link href={link.href} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                        {link.label} <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                )}
            </div>
            {children}
        </section>
    );
}
