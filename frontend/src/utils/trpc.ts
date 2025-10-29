import { createTRPCProxyClient, createWSClient, wsLink, httpBatchLink, splitLink } from '@trpc/client';
import type { AppRouter } from '../../../trpc-api/src/index';

const getBaseUrl = () => {
  if (typeof window !== 'undefined') {
    // Browser should use relative url
    return '';
  }
  // SSR should use the API URL
  return `http://trpc-api:3001`;
};

const getWsUrl = () => {
  if (typeof window !== 'undefined') {
    // Use the nginx proxy URL
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  }
  return 'ws://trpc-api:3002';
};

// Create WebSocket client (only on client-side)
const wsClient = typeof window !== 'undefined' 
  ? createWSClient({
      url: getWsUrl(),
      retryDelayMs: () => 3000,
    })
  : null;

export const trpc = createTRPCProxyClient<AppRouter>({
  links: [
    splitLink({
      condition: (op) => op.type === 'subscription',
      true: wsLink({
        client: wsClient!,
      }),
      false: httpBatchLink({
        url: `${getBaseUrl()}/api/trpc`,
      }),
    }),
  ],
});
