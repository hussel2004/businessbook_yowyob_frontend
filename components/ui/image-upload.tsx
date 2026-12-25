'use client';

import { useState, useRef, useEffect } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import Image from 'next/image';
import toast from 'react-hot-toast';
import { useTranslations } from 'next-intl';
import { getAccessToken } from '@/lib/auth/storage';
import { getApiBaseUrl, getAssetUrl } from '@/lib/api/endpoints';
import { IMAGE_TYPES, MAX_FILE_SIZE } from '@/lib/utils/files';

interface ImageUploadProps {
    value?: string;
    onChange: (url: string | undefined) => void;
    category?: string;
    className?: string;
    /** Carré pour un logo */
    aspect?: 'video' | 'square';
}

export function ImageUpload({ value, onChange, category = 'services', className, aspect = 'video' }: ImageUploadProps) {
    const shape = aspect === 'square' ? 'aspect-square' : 'aspect-video';
    const t = useTranslations('upload');
    const [isUploading, setIsUploading] = useState(false);
    const [preview, setPreview] = useState<string | null>(value || null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Sync preview with value prop changes (e.g. after form reset)
    useEffect(() => {
        setPreview(value || null);
    }, [value]);

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!IMAGE_TYPES.includes(file.type)) {
            toast.error(t('selectImage'));
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            toast.error(t('tooLarge'));
            return;
        }

        // Show local preview
        const localUrl = URL.createObjectURL(file);
        setPreview(localUrl);

        // Upload
        setIsUploading(true);
        try {
            const token = getAccessToken();
            if (!token) {
                toast.error(t('loginRequired'));
                setPreview(value || null);
                setIsUploading(false);
                return;
            }

            // 1. Get Signature from Backend
            const signatureResponse = await fetch(`${getApiBaseUrl()}/uploads/signature?folder=${category}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!signatureResponse.ok) {
                throw new Error('Failed to get upload signature');
            }

            const { signature, timestamp, cloudName, apiKey, folder } = await signatureResponse.json();

            const cloudinaryConfigured = cloudName && apiKey &&
                cloudName !== 'placeholder' && apiKey !== 'placeholder';

            let finalUrl: string;

            if (cloudinaryConfigured) {
                // 2a. Upload directly to Cloudinary
                const formData = new FormData();
                formData.append('file', file);
                formData.append('api_key', apiKey);
                formData.append('timestamp', timestamp.toString());
                formData.append('signature', signature);
                formData.append('folder', folder);

                const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
                    method: 'POST',
                    body: formData
                });

                if (!uploadResponse.ok) {
                    const errorData = await uploadResponse.json();
                    throw new Error(errorData.error?.message || 'Cloudinary upload failed');
                }

                const data = await uploadResponse.json();
                finalUrl = data.secure_url;
            } else {
                // 2b. Fallback: upload to local backend storage
                const formData = new FormData();
                formData.append('file', file);

                const uploadResponse = await fetch(`${getApiBaseUrl()}/uploads/${category}`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` },
                    body: formData
                });

                if (!uploadResponse.ok) {
                    throw new Error('Local upload failed');
                }

                const data = await uploadResponse.json();
                finalUrl = data.url;
            }

            // 3. Update parent with URL
            onChange(finalUrl);
            setPreview(finalUrl);
            toast.success(t('success'));
        } catch (error) {
            console.error('Upload error:', error);
            toast.error(t('error'));
            setPreview(value || null);
        } finally {
            setIsUploading(false);
        }
    };

    const handleRemove = () => {
        setPreview(null);
        onChange(undefined);
        if (inputRef.current) {
            inputRef.current.value = '';
        }
    };

    return (
        <div className={className}>
            <input
                ref={inputRef}
                type="file"
                accept={IMAGE_TYPES.join(',')}
                className="hidden"
                onChange={handleFileSelect}
                disabled={isUploading}
            />

            {preview ? (
                <div className="relative rounded-lg border overflow-hidden bg-muted">
                    <div className={`${shape} relative`}>
                        <Image
                            src={getAssetUrl(preview) || preview || ''}
                            alt=""
                            fill
                            className="object-cover"
                        />
                    </div>
                    {isUploading && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <Loader2 className="h-8 w-8 text-white animate-spin" />
                        </div>
                    )}
                    {!isUploading && (
                        <button
                            type="button"
                            onClick={handleRemove}
                            className="absolute right-2 top-2 rounded-full bg-background/90 p-1.5 text-foreground shadow transition-colors hover:bg-destructive hover:text-destructive-foreground"
                            aria-label={t('remove')}
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className={`w-full ${shape} flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/25 text-muted-foreground transition-colors hover:border-primary/50 hover:bg-muted/50`}
                    disabled={isUploading}
                >
                    {isUploading ? (
                        <Loader2 className="h-8 w-8 animate-spin" />
                    ) : (
                        <>
                            <div className="p-3 rounded-full bg-muted">
                                <Upload className="h-6 w-6" />
                            </div>
                            <div className="px-2 text-center">
                                <p className="text-sm font-medium">{t('clickToUpload')}</p>
                                <p className="text-xs">{t('fileHint')}</p>
                            </div>
                        </>
                    )}
                </button>
            )}
        </div>
    );
}
