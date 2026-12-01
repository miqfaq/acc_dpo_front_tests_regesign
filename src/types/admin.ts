import { UUID } from "./commonTypes"

type Role = 'admin' | 'manager' | 'user';

export interface addRole {
    uid: UUID;
    role: Role;
}