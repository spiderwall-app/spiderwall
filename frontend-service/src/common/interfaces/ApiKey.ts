export type APIKey = {
  name: string;
  created_at?: string;
  expires_date: string | null;
  active: boolean;
  key: string;
  message: string;
};
