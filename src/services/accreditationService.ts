import { createAsyncThunk } from '@reduxjs/toolkit';
import { LoginResponseDto, RegistrationRequestDto, Acc_typesResponceDto} from '../types/apiTypes';
import { ProfileApi } from '../api';
import { UserInfo } from '../types/profile';

const NAMESPACE = 'profile';

export const getAccTypes = createAsyncThunk<Acc_typesResponceDto>(
    `${NAMESPACE}/getAccTypes`,
    async (_, {rejectWithValue}) => {
        try{
            return await ProfileApi().getAccType()
        } catch (e: any) {
            return rejectWithValue(e?.message ?? "Failed to load Accreditation types")
        }
    }
    
);

export const getUserInfo = createAsyncThunk<UserInfo, void, {rejectValue: string}>(
    `${NAMESPACE}/getuserinfo`,
    async(_, {rejectWithValue}) => {
        try{
            return await ProfileApi().getUserInfo();
        } catch(e: any) {
            return rejectWithValue((e as Error).message)
        }
    }
);
