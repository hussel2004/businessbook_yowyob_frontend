'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { Star } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ModalBody, ModalFooter, ModalHeader, ModalTitle } from '@/components/ui/modal';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/api/client';
import { createReview } from '@/lib/api/reviews';
import { cn } from '@/lib/utils/cn';

interface FormValues {
    rating: number;
    title: string;
    content: string;
}

/** Donner son avis ; à placer dans une fenêtre. */
export function ReviewForm({ organizationId, onClose }: { organizationId: string; onClose: () => void }) {
    const t = useTranslations('reviews');
    const tCommon = useTranslations('common');
    const queryClient = useQueryClient();
    const [hovered, setHovered] = useState(0);
    const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormValues>({
        defaultValues: { rating: 0, title: '', content: '' },
    });
    const rating = watch('rating');

    const publish = useMutation({
        mutationFn: (data: FormValues) => createReview(organizationId, data),
        onSuccess: () => {
            toast.success(t('published'));
            queryClient.invalidateQueries({ queryKey: ['organization'] });
            queryClient.setQueryData(['has-reviewed', organizationId], true);
            onClose();
        },
    });

    register('rating', { validate: (v) => v > 0 || t('ratingMissing') });

    return (
        <form onSubmit={handleSubmit((data) => publish.mutate(data))} noValidate>
            <ModalHeader><ModalTitle>{t('write')}</ModalTitle></ModalHeader>
            <ModalBody className="space-y-5">
                {publish.error && <Alert variant="error"><AlertDescription>{errorMessage(publish.error, tCommon('error'))}</AlertDescription></Alert>}
                <fieldset className="space-y-2">
                    <legend className="text-sm font-medium">{t('yourRating')}</legend>
                    <div className="flex gap-1" onMouseLeave={() => setHovered(0)}>
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                aria-pressed={rating === star}
                                aria-label={t('stars', { rating: star })}
                                onMouseEnter={() => setHovered(star)}
                                onClick={() => setValue('rating', star, { shouldValidate: true })}
                                className="rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                <Star className={cn('h-8 w-8', star <= (hovered || rating) ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/40')} aria-hidden />
                            </button>
                        ))}
                    </div>
                    {errors.rating && <p className="text-sm text-destructive" role="alert">{errors.rating.message}</p>}
                </fieldset>
                <div className="space-y-2">
                    <Label htmlFor="review-title">{t('title')}</Label>
                    <Input id="review-title" maxLength={100} error={!!errors.title} {...register('title', { validate: (v) => !!v.trim() || t('titleMissing') })} />
                    {errors.title && <p className="text-sm text-destructive" role="alert">{errors.title.message}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="review-content">{t('content')}</Label>
                    <Textarea id="review-content" rows={5} maxLength={2000} error={!!errors.content}
                        {...register('content', { validate: (v) => v.trim().length >= 10 || t('contentTooShort') })} />
                    {errors.content && <p className="text-sm text-destructive" role="alert">{errors.content.message}</p>}
                </div>
            </ModalBody>
            <ModalFooter className="gap-2">
                <Button type="button" variant="outline" onClick={onClose}>{tCommon('cancel')}</Button>
                <Button type="submit" isLoading={publish.isPending}>{t('publish')}</Button>
            </ModalFooter>
        </form>
    );
}
