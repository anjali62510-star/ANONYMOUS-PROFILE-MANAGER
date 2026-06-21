export interface DeviceSession {
  device_id: string;
  created_at: string;
}

export interface UserProfile {
  profile_id: string;
  device_id: string;
  name: string;
  age: number;
  email: string;
  phone: string;
  address: string;
  bio: string;
  created_at: string;
  updated_at: string;
}

export interface ValidationErrors {
  name?: string;
  age?: string;
  email?: string;
  phone?: string;
  address?: string;
  bio?: string;
}

export interface ApiResponse<T = any> {
  success?: boolean;
  message?: string;
  profile?: T;
  profiles?: T[];
  error?: string;
}
