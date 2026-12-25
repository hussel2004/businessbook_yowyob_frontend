'use client';

import * as React from 'react';
import { Input, type InputProps } from './input';

const CITIES = ['Bafoussam', 'Bamenda', 'Bertoua', 'Buea', 'Douala', 'Dschang', 'Ebolowa', 'Edéa', 'Garoua', 'Kribi', 'Kumba', 'Limbé', 'Maroua', 'Mbouda', 'Ngaoundéré', 'Nkongsamba', 'Yaoundé'];

/** Ville, avec les principales proposées pendant la saisie. */
export const CityInput = React.forwardRef<HTMLInputElement, InputProps>((props, ref) => {
    const id = React.useId();
    return (
        <>
            <Input ref={ref} list={id} autoComplete="address-level2" {...props} />
            <datalist id={id}>{CITIES.map((city) => <option key={city} value={city} />)}</datalist>
        </>
    );
});
CityInput.displayName = 'CityInput';
