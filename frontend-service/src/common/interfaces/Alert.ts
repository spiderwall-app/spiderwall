export type Alert = {
  title: string;
  attack_type: string;
  source_ip: string;
  severity: string;
  status: string;
  risk_score: string;
  created_at: string;
  domain: {
    name: string;
    id: string;
  };
  description: string;
  history: Array<{
    old_status: string;
    updated_at: string;
    updated_by: {
      name: string;
      id: string;
    };
    new_status: string;
  }>;
};
