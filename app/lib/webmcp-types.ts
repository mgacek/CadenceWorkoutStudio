import type { createCadenceServices } from './cadence-services';

export type ReturnTypeOfCadenceServices = ReturnType<typeof createCadenceServices>;

declare global {
  interface Document {
    modelContext?: {
      registerTool: (registration: {
        name: string;
        description: string;
        inputSchema: Record<string, unknown>;
        annotations?: { readOnlyHint?: boolean };
        execute: (input: never) => unknown;
      }, options?: { signal?: AbortSignal }) => void | Promise<void>;
    };
  }
}
