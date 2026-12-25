/** Les deux langues disent la même chose : mêmes textes, mêmes variables. */
import en from '@/messages/en.json';
import fr from '@/messages/fr.json';

function flat(node: unknown, path = ''): Record<string, string> {
    if (typeof node === 'string') return { [path]: node };
    return Object.assign({}, ...Object.entries(node as object).map(([key, value]) => flat(value, path ? `${path}.${key}` : key)));
}
/** Noms des variables, sans les mots propres à chaque langue dans un pluriel : « other {Like} » */
const variables = (text: string) => Array.from(new Set(Array.from(text.matchAll(/(?<!(?:=\d|\bone|\bother) ?)\{(\w+)(?=[,}])/g), (m) => m[1]!))).sort();

const french = flat(fr), english = flat(en);

it('chaque texte existe en français et en anglais', () => {
    expect(Object.keys(english).sort()).toEqual(Object.keys(french).sort());
});
it('aucun texte n’est vide', () => {
    expect(Object.entries({ ...french, ...english }).filter(([, text]) => !text.trim())).toEqual([]);
});
it('les variables sont les mêmes', () => {
    expect(Object.keys(french).filter((key) => variables(french[key]!).join() !== variables(english[key] ?? '').join())).toEqual([]);
});
