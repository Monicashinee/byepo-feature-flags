export interface Organization {
  _id: string;
  name: string;
}

export interface CheckFlagResult {
  key: string;
  enabled: boolean;
  found: boolean;
}
