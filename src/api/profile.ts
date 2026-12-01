import { AxiosInstance } from './axiosInstance';
import axios, { AxiosRequestConfig } from 'axios';
import { UserInfo } from '../types/profile';

export const ProfileApi = () => {
  
  const getAccType = async () => {
    // axiosGet должен возвращать тело ответа (r.data), а не весь AxiosResponse.
    // Если ваш axiosGet возвращает AxiosResponse — см. комментарий в slice.
    const raw = await AxiosInstance().axiosGet('/profile/getAccType');
    return raw;
  };

  const getUserInfo = async ():Promise<UserInfo> => {
        return await AxiosInstance().axiosGet('/profile/getuserinfo');
  };
  return { getAccType, getUserInfo};
};