import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ExtensionToWebviewMessage,
  WebviewToExtensionMessage,
} from '../../../src/types';

// ============================================================================
// useVSCodeAPI — Bridge hook for communication with the VS Code extension host
// ============================================================================

/** Acquire the VS Code API (only once per webview session) */
function getVSCodeAPI() {
  // When running inside VS Code webview, acquireVsCodeApi is available globally
  if (typeof acquireVsCodeApi === 'function') {
    return acquireVsCodeApi();
  }
  // Fallback for development / standalone browser (mock)
  console.warn('[useVSCodeAPI] Running outside VS Code — using mock API');
  return {
    postMessage: (msg: unknown) => console.log('[Mock postMessage]', msg),
    getState: () => ({}),
    setState: (state: unknown) => console.log('[Mock setState]', state),
  };
}

// Singleton — acquireVsCodeApi can only be called once
let vscodeApi: ReturnType<typeof getVSCodeAPI> | null = null;

function getApi() {
  if (!vscodeApi) {
    vscodeApi = getVSCodeAPI();
  }
  return vscodeApi;
}

/** Options for the hook */
interface UseVSCodeAPIOptions {
  /** Called whenever a message is received from the extension host */
  onMessage?: (message: ExtensionToWebviewMessage) => void;
}

/** Return value from the hook */
interface UseVSCodeAPIReturn {
  /** Send a typed message to the extension host */
  postMessage: (message: WebviewToExtensionMessage) => void;
  /** Whether the hook is connected (i.e., running inside VS Code) */
  isConnected: boolean;
  /** Get persisted state */
  getState: <T = unknown>() => T | undefined;
  /** Persist state across webview visibility changes */
  setState: <T = unknown>(state: T) => void;
}

export function useVSCodeAPI(options?: UseVSCodeAPIOptions): UseVSCodeAPIReturn {
  const api = getApi();
  const [isConnected] = useState(() => typeof acquireVsCodeApi === 'function');
  const onMessageRef = useRef(options?.onMessage);

  // Keep the callback ref up to date
  useEffect(() => {
    onMessageRef.current = options?.onMessage;
  }, [options?.onMessage]);

  // Listen for messages from the extension host
  useEffect(() => {
    const handler = (event: MessageEvent<ExtensionToWebviewMessage>) => {
      onMessageRef.current?.(event.data);
    };

    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  // Send a message to the extension host
  const postMessage = useCallback(
    (message: WebviewToExtensionMessage) => {
      api.postMessage(message);
    },
    [api],
  );

  // State persistence helpers
  const getState = useCallback(<T = unknown>() => {
    return api.getState() as T | undefined;
  }, [api]);

  const setState = useCallback(<T = unknown>(state: T) => {
    api.setState(state);
  }, [api]);

  return { postMessage, isConnected, getState, setState };
}
