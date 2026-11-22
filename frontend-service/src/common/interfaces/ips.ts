export type IPAddress = {
  id: number | string;
  ip_address: string;
  action: "ALLOW" | "DENY";
  blocked: boolean;
  domain: {
    id: number;
    name: string;
  };
  created_at: string;
};
