export type ModelVersion = {
  id: number;

  version: number;

  accuracy: number;

  percision: number;

  recall: number;

  model_path: string;

  is_active: boolean;

  created_by: number | null;

  trained_at: string;
};
