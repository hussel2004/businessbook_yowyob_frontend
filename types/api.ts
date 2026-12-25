/** Une page de résultats, numérotée à partir de 0. */
export interface PageResponse<T> {
    content: T[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
}

export interface BaseEntity {
    id: string;
    createdAt: string;
    updatedAt: string;
}
