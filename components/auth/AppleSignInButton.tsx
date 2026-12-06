'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { authApi } from '@/services/api/authApi';
import { useAuthStore } from '@/store/authStore';

declare global {
    interface Window {
        AppleID?: {
            auth: {
                init: (config: {
                    clientId: string;
                    scope: string;
                    redirectURI: string;
                    state?: string;
                    nonce?: string;
                    usePopup: boolean;
                }) => void;
                signIn: () => Promise<{
                    authorization: {
                        code: string;
                        id_token: string;
                        state?: string;
                    };
                    user?: {
                        name?: {
                            firstName?: string;
                            lastName?: string;
                        };
                        email?: string;
                    };
                }>;
            };
        };
    }
}

interface AppleSignInButtonProps {
    text?: string;
    referralCode?: string;
    className?: string;
    onSuccess?: (response: any) => void;
}

export function AppleSignInButton({
    text = 'Continue with Apple',
    referralCode,
    className = '',
    onSuccess,
}: AppleSignInButtonProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectTo = searchParams?.get('redirect') || '/';
    const { setAuth } = useAuthStore();
    const [loading, setLoading] = useState(false);
    const [sdkReady, setSdkReady] = useState(false);

    const clientId = process.env.NEXT_PUBLIC_APPLE_CLIENT_ID || 'org.digetech.kash.web';

    useEffect(() => {
        // Load Apple Sign-In JS SDK if not present
        if (typeof window === 'undefined') return;

        if (window.AppleID) {
            initAppleSDK();
            setSdkReady(true);
            return;
        }

        const scriptId = 'apple-signin-sdk';
        if (!document.getElementById(scriptId)) {
            const script = document.createElement('script');
            script.id = scriptId;
            script.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';
            script.async = true;
            script.onload = () => {
                initAppleSDK();
                setSdkReady(true);
            };
            document.head.appendChild(script);
        } else {
            setSdkReady(true);
        }
    }, [clientId]);

    const initAppleSDK = () => {
        try {
            if (window.AppleID?.auth) {
                window.AppleID.auth.init({
                    clientId,
                    scope: 'name email',
                    redirectURI: `${window.location.origin}/login`,
                    usePopup: true,
                });
            }
        } catch (e) {
            console.warn('AppleID.auth.init error:', e);
        }
    };

    const handleAppleSignIn = async () => {
        if (!clientId) {
            toast.info('Apple Sign-In is configured. Set NEXT_PUBLIC_APPLE_CLIENT_ID in your web environment to connect.');
            return;
        }

        if (!window.AppleID?.auth) {
            toast.error('Apple Sign-In is initializing. Please try again in a moment.');
            return;
        }

        setLoading(true);
        try {
            initAppleSDK();
            const appleRes = await window.AppleID.auth.signIn();

            if (!appleRes?.authorization?.id_token) {
                throw new Error('Apple did not return a valid identity token.');
            }

            let clientName: string | undefined;
            if (appleRes.user?.name) {
                const parts = [appleRes.user.name.firstName, appleRes.user.name.lastName].filter(Boolean);
                if (parts.length > 0) clientName = parts.join(' ');
            }

            const response = await authApi.appleAuth({
                identity_token: appleRes.authorization.id_token,
                name: clientName,
                email: appleRes.user?.email,
                referral_code: referralCode,
            });

            // Store authentication
            setAuth(
                {
                    id: response.user?.id || '',
                    email: response.user?.email || '',
                    username: response.user?.username || clientName || 'Apple User',
                    number: response.user?.number || '',
                    role: response.user?.role || (response.user?.is_seller ? 'seller' : 'buyer'),
                    createdAt: response.user?.date_joined || new Date().toISOString(),
                    referralCode: response.user?.ambassador_code || '',
                    ambassador_code: response.user?.ambassador_code || null,
                    is_ambassador: response.user?.is_ambassador || false,
                    referred_by: response.user?.referred_by || null,
                    image: response.user?.image || null,
                    has_shop: response.user?.has_shop || false,
                    location: response.user?.location || '',
                } as any,
                response.access,
                response.refresh
            );

            if (onSuccess) {
                onSuccess(response);
                return;
            }

            const isProfileIncomplete =
                !response.profile_completed ||
                !response.user?.number ||
                !response.user?.location;

            if (isProfileIncomplete) {
                toast.info('Please complete your profile and enter a referral code if you have one');
                router.push(`/complete-profile?redirect=${encodeURIComponent(redirectTo)}`);
            } else {
                const skipped =
                    typeof window !== 'undefined' && response.user?.id
                        ? localStorage.getItem(`kash_referral_prompt_skipped_${response.user.id}`)
                        : null;
                if (!response.user?.referred_by && (response.is_new_user || !skipped)) {
                    router.push(`/complete-profile?referral_only=1&redirect=${encodeURIComponent(redirectTo)}`);
                } else {
                    toast.success('Welcome back!');
                    router.push(redirectTo);
                }
            }
        } catch (error: any) {
            if (error?.error === 'popup_closed_by_user') {
                return;
            }
            console.error('Apple authentication error:', error);
            toast.error(error?.message || 'Apple Sign-In was cancelled or failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            type="button"
            disabled={loading}
            onClick={handleAppleSignIn}
            className={`w-full flex items-center justify-center gap-3 px-4 py-3 bg-black hover:bg-neutral-900 text-white font-semibold rounded-2xl transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${className}`}
        >
            {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.61-.75 1.04-1.8 0.92-2.85-.9.04-2 0.6-2.65 1.35-.57.66-.99 1.73-.86 2.76 1.01.08 2-.51 2.59-1.26z" />
                </svg>
            )}
            <span>{text}</span>
        </button>
    );
}
