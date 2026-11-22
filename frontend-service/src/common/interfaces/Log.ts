export type DecisionStep = {
  stage: string;
  outcome: string;
  detail?: string;
  rule_ids?: string[];
  model_version?: number;
  score?: number;
  challenge_threshold?: number;
  block_threshold?: number;
};

export type Log = {
  id: number;

  ip: string;

  domain?: LogDomain;

  content: string;

  method: string;

  url: string | null;

  query_string: string | null;

  status_code: number;

  response_time: number | null;

  request_size: number;

  response_size: number;

  action: string | null;

  risk_score: number;

  attack: boolean;

  attack_type: string;

  country: string | null;

  city: string | null;

  content_type: string | null;

  user_agent: string;

  length: string;

  cookie: string;

  accept: string;

  sql_keyword_count: number;

  xss_keyword_count: number;

  traversal_count: number;

  special_char_count: number;

  encoded_char_count: number;

  payload_length: number;

  classification: string;

  created_at: string;

  payload: string | null;
  decision_trace?: DecisionStep[] | null;
};

export interface LogDomain {
  id: number;
  name: string;
}
export interface LogListItem {
  id: number;
  ip: string;
  domain: number;
  method: string;
  url: string | null;
  status_code: number;
  response_time: number | null;
  action: string | null;
  risk_score: number;
  attack: boolean;
  attack_type: string;
  country: string | null;
  city: string | null;
  classification: string;
  created_at: string;
}
