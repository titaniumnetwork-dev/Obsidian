declare global {
  interface Env {
    DISCORD_SESSIONS?: KVNamespace;
    DISCORD_CLIENT_ID?: string;
    DISCORD_CLIENT_SECRET?: string;
    SESSION_SECRET?: string;
    DISCORD_PUBLIC_ORIGIN?: string;
    DISCORD_REDIRECT_URI?: string;
    DISCORD_ALLOWED_ORIGINS?: string;
    DISCORD_API_PROXY_URL?: string;
  }

  namespace App {
    interface Platform {
      env: Env;
      ctx?: ExecutionContext;
      caches: CacheStorage;
      cf?: IncomingRequestCfProperties;
    }
  }
}

declare module "virtual:cipher-font" {
  export const fontFamily: string;
  export const className: string;
  export function encode(text: string | number | null | undefined): string;
}

export {};
