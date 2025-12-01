// src/global.d.ts
export {};

declare global {
  interface Window {
    chrome?: typeof chrome;
  }

  const chrome: {
    runtime?: {
      sendMessage: (
        message: any,
        responseCallback?: (response: any) => void
      ) => void;
      lastError?: { message: string };
    };
  };
}
