import axios, { AxiosRequestConfig } from 'axios';
import { access_token } from '../constants/commonConstants';

export const API_BASE_URL = 'https://diplom1.cloudpub.ru';

export const AxiosInstance = (accessToken: string = '') => {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true, 
  });

  instance.interceptors.request.use((config) => {
    const token =
      sessionStorage.getItem(access_token) ??
      sessionStorage.getItem('access_token') ??
      accessToken;

    if (token) {
      config.headers = config.headers ?? {};

      config.headers.Authorization = `${token}`;
    }
    return config;
  });

  instance.interceptors.response.use(
  (r) => r,
  (error) => {
    // Никаких глобальных редиректов и sessionStorage.clear().
    // 401 пробрасываем как обычную ошибку — пусть thunk решает.
    return Promise.reject(error);
  },
);

  const axiosGet = async (url = '', config?: AxiosRequestConfig) =>
    (await instance.get(url, config)).data;
  const axiosPost = async (url = '', data: unknown = {}, config?: AxiosRequestConfig) =>
    (await instance.post(url, data, config)).data;
  const axiosPut = async (url = '', data: unknown = {}, config?: AxiosRequestConfig) =>
    (await instance.put(url, data, config)).data;
  const axiosPatch = async (url = '', data: unknown = {}, config?: AxiosRequestConfig) =>
    (await instance.patch(url, data, config)).data;
  const axiosDelete = async (url = '', config?: AxiosRequestConfig) =>
    (await instance.delete(url, config)).data;
  const axiosBlob = async (url = '', data: unknown = {}, config?: AxiosRequestConfig) =>
    (await instance.post(url, data, { ...config, responseType: 'blob' })).data;


  
  return {
    instance, axiosGet, axiosPost, axiosPut, axiosPatch, axiosDelete, axiosBlob,
  };
};