export interface Profile {
  name: string;
  email: string;
  last_name: string;
  jobs: string;
  org_name: string;
  profile_image: string | Blob | File;
  password: string;
  two_factor_confirmed_at: string;
}
