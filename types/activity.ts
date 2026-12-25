/**
 * Activité en ligne d'une entreprise : ce qu'un client peut demander, et ce que l'entreprise règle.
 */
export type OrderKind = 'ORDER' | 'BOOKING' | 'QUOTE';

/** Choix du commerçant pour un service ; AUTO suit le modèle d'activité. */
export type OrderMode = 'AUTO' | OrderKind | 'NONE';

export type ActivityStatus = 'ACTIVE' | 'PAUSED' | 'NONE';

/** Vu par un visiteur. */
export interface PublicActivity {
    status: ActivityStatus;
    template: string | null;
    kinds: OrderKind[];
    /** Réserver sans choisir de service (une table) */
    openBooking: boolean;
    /** 1 = lundi */
    openDays: number[];
    /** Identifiant du service → comment on l'obtient ; absent s'il est seulement présenté */
    services: Record<string, OrderKind>;
    timeZone: string;
}

export interface Slot {
    start: string;
    end: string;
    /** 0 = complet */
    freePlaces: number;
}

/** Application que l'entreprise a construite avec Business Core. */
export interface PublicApplication {
    id: string;
    name: string;
    description: string | null;
    logoUrl: string | null;
    color: string | null;
    url: string | null;
    supportEmail: string | null;
}

export interface ActivityTemplate {
    code: string;
    name: string;
    description: string;
    kinds: OrderKind[];
}

export interface OpeningRange {
    /** 1 = lundi */
    day: number;
    /** « 09:00 » ; une fin à 00:00 signifie minuit */
    start: string;
    end: string;
    stepMinutes: number;
    places: number;
}

export type RuleType =
    | 'MONTANT_MINIMUM'
    | 'MONTANT_MAXIMUM'
    | 'QUANTITE_MAXIMUM'
    | 'REMISE_MONTANT'
    | 'REMISE_QUANTITE'
    | 'ALERTE_MONTANT';

export interface ActivityRule {
    id: string;
    /** AVANCEE : écrite dans la console développeur, non modifiable ici */
    type: RuleType | 'AVANCEE';
    kind: OrderKind | null;
    threshold: number | null;
    discount: number | null;
    condition: string | null;
}

export interface ServiceMode {
    id: string;
    name: string;
    active: boolean;
    orderMode: OrderMode | null;
    kind: OrderKind | null;
    /** A un prix ferme, donc peut être commandé directement */
    priced: boolean;
}

/** Vu par l'entreprise. */
export interface ManagedActivity {
    status: ActivityStatus;
    kernelLinked: boolean;
    /** Faux si le moteur n'a pas répondu : schedule et rules sont alors null */
    engineAvailable: boolean;
    template: string | null;
    templateName: string | null;
    activatedAt: string | null;
    catalogPending: boolean;
    openBooking: boolean;
    kinds: OrderKind[];
    schedule: OpeningRange[] | null;
    rules: ActivityRule[] | null;
    services: ServiceMode[];
    timeZone: string;
}

/** Une opération réellement exécutée par le moteur. */
export interface EngineEvent {
    id: string;
    kind: OrderKind | null;
    operation: string;
    status: string;
    amount: number | null;
    currency: string | null;
    slot: string | null;
    notes: string[];
    sentToKernel: boolean;
    createdAt: string;
}
