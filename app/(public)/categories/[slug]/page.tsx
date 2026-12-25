import { redirect } from 'next/navigation';

/** Ancienne adresse d'une catégorie : la recherche en donne la liste, avec ses filtres. */
export default function CategoryPage({ params }: { params: { slug: string } }) {
    redirect(`/search?category=${encodeURIComponent(params.slug)}`);
}
