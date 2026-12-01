export interface UserRecord {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: string;
  createdAt: string;
}

export type PublicUser = Omit<UserRecord, 'passwordHash'>;
