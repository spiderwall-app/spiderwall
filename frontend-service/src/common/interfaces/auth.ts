import type { AuthenticationTypes } from "../enums/auth";

export interface LoginForm {
  email: string;
  password: string;
}

export interface RegisterForm {
  email: string;
  password: string;
  password_confirmation: string;
  terms_of_service: boolean;
  privacy_policy: boolean;
}

export interface ForgotPasswordForm {
  email: string;
}

export interface Authenticated {
  type: AuthenticationTypes;
  authenticated: boolean;
  user: Record<string, unknown>;
}
export interface Registered {
  user: any;
  token: string;
}
