'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Download, ExternalLink } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';
import { Modal, ModalBody, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api/client';
import { cn } from '@/lib/utils/cn';
import { safeExternalUrl } from '@/lib/utils/links';

interface DocumentPreviewProps {
    title: string;
    fileUrl: string;
    fileName?: string | null;
    onClose: () => void;
}

/**
 * Pièce que seules l'entreprise et l'administration peuvent lire : elle est demandée avec la session, une simple
 * adresse d'image serait refusée. Les anciennes pièces, hébergées ailleurs, s'ouvrent par leur lien et sans la session.
 */
export function DocumentPreview({ title, fileUrl, fileName, onClose }: DocumentPreviewProps) {
    const t = useTranslations('verification');
    const isPrivate = fileUrl.startsWith('/api/');
    const elsewhere = isPrivate ? undefined : safeExternalUrl(fileUrl);
    const { data: file, error } = useQuery({
        queryKey: ['private-file', fileUrl],
        queryFn: async () => (await apiClient.get<Blob>(fileUrl.slice('/api'.length), { responseType: 'blob' })).data,
        enabled: isPrivate,
        gcTime: 0,
        retry: false,
    });
    const [address, setAddress] = useState<string>();
    useEffect(() => {
        if (!file) return;
        const url = URL.createObjectURL(file);
        setAddress(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);
    const link = cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-2');

    return (
        <Modal open onOpenChange={onClose} size="xl">
            <ModalHeader><ModalTitle>{title}</ModalTitle></ModalHeader>
            <ModalBody className="space-y-4">
                {error || (!isPrivate && !elsewhere) ? <p role="alert" className="py-12 text-center text-muted-foreground">{t('unreadable')}</p>
                    : elsewhere ? <a href={elsewhere} target="_blank" rel="noopener noreferrer" className={link}><ExternalLink className="h-4 w-4" aria-hidden /> {t('openElsewhere')}</a>
                        : !file || !address ? <Skeleton className="h-[60vh] rounded-lg" />
                            : (
                                <>
                                    {file.type === 'application/pdf'
                                        ? <iframe src={address} title={title} className="h-[60vh] w-full rounded-lg border" />
                                        // eslint-disable-next-line @next/next/no-img-element -- le fichier n'existe que dans cette page
                                        : <img src={address} alt={title} className="mx-auto max-h-[60vh] rounded-lg object-contain" />}
                                    <a href={address} download={fileName ?? title} className={link}><Download className="h-4 w-4" aria-hidden /> {t('download')}</a>
                                </>
                            )}
            </ModalBody>
        </Modal>
    );
}
