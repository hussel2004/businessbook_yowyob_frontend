'use client';

import { useTranslations } from 'next-intl';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { VerificationDocument } from '@/types/organization';

const VARIANT: Record<VerificationDocument['status'], BadgeProps['variant']> = { pending: 'warning', approved: 'success', rejected: 'destructive' };

export function DocumentStatus({ status }: { status: VerificationDocument['status'] }) {
    return <Badge variant={VARIANT[status]}>{useTranslations('verification')(`status.${status}`)}</Badge>;
}

const TYPES = ['business_license', 'tax_certificate', 'id_card', 'ownership_proof', 'utility_bill', 'incorporation', 'tax_id', 'other'] as const;

/** Nom d'un type de document ; les anciens dossiers en utilisent quelques-uns qu'on ne propose plus. */
export function useDocumentType() {
    const t = useTranslations('verification');
    return (type: string) => t(`type.${TYPES.find((known) => known === type.toLowerCase()) ?? 'other'}`);
}
