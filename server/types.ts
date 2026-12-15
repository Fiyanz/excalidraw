export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export interface AppVariables {
  user: AuthenticatedUser;
}

export interface AppEnv {
  Variables: AppVariables;
}
