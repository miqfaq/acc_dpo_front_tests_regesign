import { configureStore } from '@reduxjs/toolkit';
import { userReducer, profileReducer } from './slices';

export const store = configureStore({
  reducer: {
    user: userReducer,
    acc: profileReducer,   // ключ остаётся 'acc'
  },
});

// было: ReturnType;  — неверно
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;