import { UnknownAction, createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { ProfileApi } from '../../api';
import { access_token } from '../../constants/commonConstants';
import type { Accreditation, UserInfo } from '../../types/profile';

const NAME = 'profile';

const setItemToSessionStorage = (key: string, value?: string | null) => {
  if (!value) sessionStorage.removeItem(key);
  else sessionStorage.setItem(key, value);
};

// ★ единый thunk с нормализацией под все возможные формы ответа
export const getAccTypes = createAsyncThunk<
  Accreditation[],
  void,
  { rejectValue: string }
>('profile/getAccTypes', async (_, { rejectWithValue }) => {
  try {
    const payload = await ProfileApi().getAccType();

    // payload может быть:
    // 1) { status, message, data: { types: [...] } }
    // 2) { status, message, data: [...] }
    // 3) { types: [...] }
    // 4) [...]
    let types: Accreditation[] = [];
    if (Array.isArray(payload)) {
      types = payload;
    } else if (Array.isArray(payload?.competencies)) {
      types = payload.competencies;
    } else if (Array.isArray(payload?.data?.types)) {
      types = payload.data.types;
    } else if (Array.isArray(payload?.data)) {
      types = payload.data;
    }

    return types;
  } catch (e: any) {
    return rejectWithValue(
      e?.response?.data?.detail ?? e?.message ?? 'network error',
    );
  }
});

export const getUserInfo = createAsyncThunk<UserInfo, void, {rejectValue: string}>('profile/getuserinfo', async (_, {rejectWithValue}) => {
  try {
    return await ProfileApi().getUserInfo();
  } catch (e: any) {
    return rejectWithValue(e?.resonse?.data?.detail ?? e?.message ?? 'network error')
  }
})

interface ProfileState {
  loading: boolean;
  acc_types: Accreditation[];
  error: string | null;
}

const initialState: ProfileState = {
  loading: false,
  acc_types: [],
  error: null,
};

const isLoading = (a: UnknownAction) => a.type.endsWith('/pending');
const isError   = (a: UnknownAction) => a.type.endsWith('/rejected');

const profileSlice = createSlice({
  name: NAME,
  initialState,
  reducers: {
    logOut(state) {
      state.loading = false;
      state.acc_types = [];
      state.error = null;
      setItemToSessionStorage(access_token, null);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getAccTypes.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.acc_types = action.payload;
      })
      .addMatcher(isLoading, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addMatcher(isError, (state, action: any) => {
        state.loading = false;
        state.error = String(action.payload ?? action.error?.message ?? 'error');
      });
  },
});

export const { logOut } = profileSlice.actions;
export const profileReducer = profileSlice.reducer;