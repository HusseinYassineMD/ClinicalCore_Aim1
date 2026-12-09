export type AdrcRosterMatch = {
  personId: string;
  personName: string;
  adrcCores?: string[];
};

export type AdrcPublication = {
  pmid: string;
  title: string;
  journal: string;
  pubDate: string;
  authors: string[];
  matchedKeywords: string[];
  pubmedUrl: string;
  isNewThisMonth: boolean;
  firstSeenOnDashboard?: boolean;
  rosterMatches?: AdrcRosterMatch[];
  personId: string;
  personName: string;
  adrcCores?: string[];
};

export type AdrcGrant = {
  applId?: number | string;
  projectNum?: string;
  title: string;
  piName: string;
  activityCode?: string;
  organization?: string;
  projectStartDate?: string;
  projectEndDate?: string;
  awardAmount?: number | null;
  agencyCode?: string;
  url?: string;
  personId: string;
  personName: string;
  adrcCores?: string[];
  rosterMatches?: AdrcRosterMatch[];
  isNewThisMonth: boolean;
  firstSeenOnDashboard?: boolean;
};

export type AdrcKeywordScholarIndexRow = {
  keyword: string;
  uniqueScholars: number;
  publicationCount: number;
  scholarPersonIds?: string[];
};

export type AdrcPublicationsGrantsFeed = {
  meta: {
    lastSync: string;
    reportingMonth: string;
    reportingMonthLabel: string;
    windowStart: string;
    windowEnd: string;
    rosterSource: string;
    keywordsSource: string;
    rosterCount: number;
    apis: string;
    newPublicationsThisMonth: number;
    newGrantsThisMonth: number;
    totalPublicationsInFeed: number;
    totalGrantsInFeed: number;
    uniqueScholarsInPublicationFeed: number;
    liveFeedSources?: string[];
    syncSchedule?: string;
    liveFeedPath?: string;
  };
  publications: AdrcPublication[];
  grants: AdrcGrant[];
  keywordScholarIndex?: AdrcKeywordScholarIndexRow[];
};