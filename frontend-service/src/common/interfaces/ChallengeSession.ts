export type ChallengeSession = {
  token: string;
  ip_address: string;
  domain_name?: string;
  domain: {
    name: string;
    id: string;
  };
  passed: boolean;
  created_at: string;
  expires_at: string;
  attempts: Array<any>;
};
