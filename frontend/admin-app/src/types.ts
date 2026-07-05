export interface Organization {
  _id: string;
  name: string;
}

export interface FeatureFlag {
  _id: string;
  key: string;
  enabled: boolean;
  organization: string;
  createdAt: string;
}
