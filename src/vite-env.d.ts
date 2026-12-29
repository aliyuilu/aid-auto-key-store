/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly sheetsApiUrl: string;
  readonly VITE_SITE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
