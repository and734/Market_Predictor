export interface Source {
  title: string;
  uri: string;
}

export interface AnalysisResult {
  id?: string;
  ticker: string;
  date: string; // ISO string
  content: string;
  sources: Source[];
  userId: string;
}

export interface UserProfile {
  uid: string;
  isAnonymous: boolean;
}
