import type { ModelContext } from './lib/workout-studio-webmcp.ts';

declare global {
  interface Document {
    modelContext?: ModelContext;
  }
}

export {};
