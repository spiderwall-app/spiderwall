export type RateLimit = {
  id: number | string;
  domain: number | string;
  domain_name?: string;
  route: string;
  time: number;
  second: number;
  request: number;
  time_unit: string;
  enabled: boolean;
  created_at?: string;
  updated_at?: string;
};
