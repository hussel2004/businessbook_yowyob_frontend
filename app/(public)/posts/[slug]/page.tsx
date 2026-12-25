import type { Metadata } from 'next';
import { getPostBySlug } from '@/lib/api/public';
import PostPageClient from './client';

interface Props {
    params: { slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const post = await getPostBySlug(params.slug).catch(() => null);
    return post ? { title: post.title, description: post.excerpt || post.content.slice(0, 160) } : {};
}

export default function PostPage({ params }: Props) {
    return <PostPageClient slug={params.slug} />;
}
