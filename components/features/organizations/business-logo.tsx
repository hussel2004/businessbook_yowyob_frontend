import { getAssetUrl } from '@/lib/api/endpoints';
import { cn } from '@/lib/utils/cn';

/** Logo d'une entreprise, ou son initiale. Le nom figure toujours à côté. */
export function BusinessLogo({ name, url, className }: { name: string; url?: string | null; className?: string }) {
    return (
        <span className={cn('flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-xl font-bold text-primary', className)}>
            {url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={getAssetUrl(url)} alt="" className="h-full w-full object-cover" />
                : name.charAt(0).toUpperCase()}
        </span>
    );
}
