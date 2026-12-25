/** Point-virgule et marque UTF-8 : le fichier s'ouvre tel quel dans un tableur réglé en français. */
export function toCsv(rows: (string | number)[][]): string {
    const cell = (value: string | number) => {
        const text = String(value);
        return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    return '\uFEFF' + rows.map((row) => row.map(cell).join(';')).join('\r\n');
}

export function downloadCsv(name: string, rows: (string | number)[][]) {
    const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: name });
    link.click();
    URL.revokeObjectURL(url);
}
