/** Audience d'une fiche sur une période. */
export interface StatisticsSummary {
    startDate: string;
    endDate: string;
    totalViews: number;
    uniqueVisitors: number;
    totalClicks: number;
    phoneClicks: number;
    whatsappClicks: number;
    emailClicks: number;
    websiteClicks: number;
    directionsClicks: number;
    totalSearchImpressions: number;
    favorites: number;
    shares: number;
}

/** Une journée ; les jours sans visite ne sont pas envoyés. */
export interface StatisticsDay {
    date: string;
    views: number;
    uniqueViews: number;
    clicksPhone: number;
    clicksWhatsapp: number;
    clicksEmail: number;
    clicksWebsite: number;
    clicksDirections: number;
    searchAppearances: number;
    favoritesAdded: number;
    shares: number;
}
