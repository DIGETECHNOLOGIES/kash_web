'use client';

import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Toaster } from 'sonner';
import '@/locales/i18n';
import { useThemeStore } from '@/store/themeStore';
import dynamic from 'next/dynamic';

const GlobalCallProvider = dynamic(
    () => import('@/components/common/CallUI').then(m => m.GlobalCallProvider),
    { ssr: false }
);

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 60 * 1000,
            retry: 1,
        },
    },
});

export function RootProvider({ children }: { children: React.ReactNode }) {
    const [mounted, setMounted] = useState(false);
    const { mode, syncSystemTheme } = useThemeStore();

    useEffect(() => {
        setMounted(true);
        syncSystemTheme();

        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
            return;
        }

        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleChange = () => {
            if (useThemeStore.getState().mode === 'system') {
                useThemeStore.getState().syncSystemTheme();
            }
        };

        if (typeof mediaQuery.addEventListener === 'function') {
            mediaQuery.addEventListener('change', handleChange);
            return () => mediaQuery.removeEventListener('change', handleChange);
        }
        mediaQuery.addListener(handleChange);
        return () => mediaQuery.removeListener(handleChange);
    }, [mode, syncSystemTheme]);

    if (!mounted) {
        return <div className="min-h-screen bg-background" />;
    }

    return (
        <QueryClientProvider client={queryClient}>
            <GlobalCallProvider>
                {children}
            </GlobalCallProvider>
            <Toaster position="top-right" richColors />
            <ReactQueryDevtools initialIsOpen={false} />
        </QueryClientProvider>
    );
}
