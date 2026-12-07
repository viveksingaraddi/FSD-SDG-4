/**
 * Application entry point.
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { App } from './App.js';
import { ApiClientError } from './lib/apiClient.js';
import './styles/globals.css';

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  // `status: 0` is the client's "network error / backend unreachable" marker.
  // Retrying it only multiplies the request storm (and Vite proxy error spam)
  // while the API is down, so fail fast and let the error state render.
  if (error instanceof ApiClientError && error.status === 0) {
    return false;
  }
  return failureCount < 1;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: shouldRetryQuery,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error(
    'Root element #root not found in DOM. Ensure index.html contains <div id="root">.',
  );
}

createRoot(rootElement).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </React.StrictMode>,
);
