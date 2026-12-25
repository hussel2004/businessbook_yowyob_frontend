import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/utils/cn';

export function Logo({ className, iconOnly = false }: { className?: string; iconOnly?: boolean }) {
    return (
        <Link href="/" className={cn('flex items-center gap-2', className)}>
            <Image src="/businessbook_logo.png" alt={iconOnly ? 'BusinessBook' : ''} width={40} height={40} className="rounded-lg" priority />
            {!iconOnly && <span className="text-xl font-bold tracking-tight">BusinessBook</span>}
        </Link>
    );
}
