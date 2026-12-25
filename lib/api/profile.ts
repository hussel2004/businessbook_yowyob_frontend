import { put } from './client';

/** Un champ absent ne change pas ; un texte vide retire la photo. */
export interface ProfileInput {
    displayName: string;
    firstName: string;
    lastName: string;
    avatarUrl: string;
}

export const updateProfile = (input: ProfileInput) => put<void>('/actors/me', input);
