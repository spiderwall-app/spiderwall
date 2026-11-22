export interface IPReputation {
  id: number;

  ip_address: string;

  reputation_score: number;
  trust_score: number;

  attack_count: number;
  challenge_count: number;
  blocked_count: number;
  total_request: number;

  is_blacklisted: boolean;

  first_seen: string;
  last_seen: string;

  created_at: string;
  updated_at: string;
}
