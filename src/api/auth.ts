import { AxiosInstance } from './axiosInstance';
import { access_token} from '../constants/commonConstants';
import type {
  LoginRequestDto,
  LoginResponseDto,
  RegistrationRequestDto,
} from '../types/apiTypes';

export const AuthApi = () => {
  const { axiosPost } = AxiosInstance();

  const signIn = async (loginData: LoginRequestDto): Promise<LoginResponseDto> => {
    sessionStorage.clear();

    const raw = await axiosPost('/auth/login', loginData);
    const data: LoginResponseDto =
      typeof raw === 'string' ? JSON.parse(raw) : (raw as LoginResponseDto);

    if (!data?.access_token) {
      throw new Error('Некорректный ответ /login');
    }

    sessionStorage.setItem(access_token, data.access_token);


    return data;
  };

  const signUp = async (data: RegistrationRequestDto) => {
    await axiosPost('/auth/register', data);
  };

  const signOut = () => {
    sessionStorage.clear();
  };

  return { signIn, signUp, signOut };
};