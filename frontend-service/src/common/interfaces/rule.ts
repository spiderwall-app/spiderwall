export type Rule = {
  id: number | string;
  name: string;
  description: string;
  rule_group: {
    id: number | string;
    name: string;
  };

  group: number | string;
  pattern: string;
  enabled: boolean;
  score: number;
  action: string;
  group_name: string;
};
