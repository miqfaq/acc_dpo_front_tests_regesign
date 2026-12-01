import { Accreditation, UserInfo } from "./profile";

// === Auth ===
export interface LoginRequestDto {
  login: string;
  password: string;
}

export interface LoginResponseDto {
  access_token: string;
  usename: string; // опечатка бэкенда
  role: string;
}

// Алиас под старое имя в userService.ts
export type RegistrationRequestDto = {
  login: string;
  password: string;
};

export interface Acc_typesResponceDto{
  types: Array<Accreditation>;
}

export interface UserInfoDto{
  info: UserInfo;
}

