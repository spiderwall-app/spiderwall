export type RateLimitViolation = {
  id: number | string;

  domain: number | string;

  domain_name?: string;

  ip_address?: string | null;

  route?: string | null;

  request_count: number;

  created_at: string;
};
