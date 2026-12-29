/// <reference types="unplugin-icons/types/svelte5" />
import type { D1Database, Fetcher } from '@cloudflare/workers-types';

declare global {
  namespace App {
    interface Platform {
      env: {
        DB: D1Database;
        ASSETS: Fetcher;
      };
    }
  }
}

export {};
