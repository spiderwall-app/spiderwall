export interface IPAddress {
  id: number;
  ip_address: string;
  blocked: boolean;
  action: string;
  domain_id?: number;
  created_at?: string;
  updated_at?: string;
}

export interface IPAddressListResponse {
  success: boolean;
  message: string;
  data: IPAddress[];
}

export interface IPAddressResponse {
  success: boolean;
  message: string;
  data: IPAddress;
}

export interface CreateIPAddressPayload {
  ip_address: string;
  blocked: boolean;
  action: string;
  domain_id: string;
  domain: string;
}

export interface UpdateIPAddressPayload {
  ip_address?: string;
  blocked?: boolean;
  action?: string;
}

export interface IPCheckPayload {
  ip_address: string;
  domain_id: number;
}

export interface IPCheckData {
  blocked: boolean;
  action: string;
}

export interface IPCheckResponse {
  success: boolean;
  message: string;
  data: IPCheckData;
}
