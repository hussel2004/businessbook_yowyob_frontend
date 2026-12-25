/** Règles du mot de passe, les mêmes que celles du serveur ; la clé est un texte de l'espace « auth ». */
export const PASSWORD_RULES = [
    { key: 'ruleLength', test: /^.{10,}$/ },
    { key: 'ruleUpper', test: /[A-Z]/ },
    { key: 'ruleLower', test: /[a-z]/ },
    { key: 'ruleDigit', test: /[0-9]/ },
    { key: 'ruleSymbol', test: /[^A-Za-z0-9]/ },
] as const;

export const isStrongPassword = (value: string) => PASSWORD_RULES.every((rule) => rule.test.test(value));

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const isUsername = (value: string) => /^[A-Za-z0-9][A-Za-z0-9._-]{1,30}[A-Za-z0-9]$/.test(value.trim());
