/**
 * 登录能力预留（说明书 8.x · P1）
 * 本期不接真实登录。
 */
export interface AuthSession {
  openId?: string;
  unionId?: string;
  nickName?: string;
}

export interface AuthAdapter {
  /** 是否已登录 */
  isLoggedIn(): boolean;
  /** 静默/主动登录；失败返回 null */
  login(): Promise<AuthSession | null>;
  logout(): Promise<void>;
}

export function createNoopAuth(): AuthAdapter {
  return {
    isLoggedIn() {
      return false;
    },
    async login() {
      return null;
    },
    async logout() {
      // no-op
    },
  };
}
