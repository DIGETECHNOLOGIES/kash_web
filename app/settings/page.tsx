'use client';

import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card } from '@/components/common/Card';
import { useThemeStore } from '@/store/themeStore';
import { useTranslation } from 'react-i18next';
import { Moon, Sun, Languages, Bell, Shield, Smartphone, Mail } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { notificationApi } from '@/services/api/notificationApi';
import { toast } from 'sonner';

export default function SettingsPage() {
    const { mode, resolvedMode, setTheme } = useThemeStore();
    const { t, i18n } = useTranslation();

    const [pushNotifications, setPushNotifications] = useState(true);
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [loadingPrefs, setLoadingPrefs] = useState(false);

    useEffect(() => {
        let isMounted = true;
        const loadPreferences = async () => {
            try {
                setLoadingPrefs(true);
                const prefs = await notificationApi.getPreferences();
                if (isMounted && prefs) {
                    if (typeof prefs.push_notifications_enabled === 'boolean') {
                        setPushNotifications(prefs.push_notifications_enabled);
                    }
                    if (typeof prefs.email_notifications_enabled === 'boolean') {
                        setEmailNotifications(prefs.email_notifications_enabled);
                    }
                }
            } catch {
                // Graceful fallback to defaults
            } finally {
                if (isMounted) setLoadingPrefs(false);
            }
        };
        loadPreferences();
        return () => {
            isMounted = false;
        };
    }, []);

    const handleTogglePush = async (newValue: boolean) => {
        const prev = pushNotifications;
        setPushNotifications(newValue);
        try {
            await notificationApi.updatePreferences({ push_notifications_enabled: newValue });
            toast.success(
                newValue
                    ? t('settings.pushNotificationsEnabled', 'Push notifications enabled')
                    : t('settings.pushNotificationsDisabled', 'Push notifications disabled')
            );
        } catch (error: any) {
            setPushNotifications(prev);
            toast.error(error?.message || 'Failed to update notification preferences');
        }
    };

    const handleToggleEmail = async (newValue: boolean) => {
        const prev = emailNotifications;
        setEmailNotifications(newValue);
        try {
            await notificationApi.updatePreferences({ email_notifications_enabled: newValue });
            toast.success(
                newValue
                    ? t('settings.emailNotificationsEnabled', 'Email notifications enabled')
                    : t('settings.emailNotificationsDisabled', 'Email notifications disabled')
            );
        } catch (error: any) {
            setEmailNotifications(prev);
            toast.error(error?.message || 'Failed to update notification preferences');
        }
    };

    const changeLanguage = (lang: string) => {
        i18n.changeLanguage(lang);
    };

    return (
        <MainLayout>
            <div className="max-w-3xl mx-auto py-12">
                <h1 className="text-4xl font-black italic tracking-tighter uppercase mb-2">Settings</h1>
                <p className="text-text-secondary mb-12 font-medium">Personalize your KASH experience</p>

                <div className="space-y-6">
                    {/* Appearance */}
                    <section>
                        <h2 className="text-xs font-black uppercase tracking-widest text-text-secondary mb-4 ml-1">Appearance</h2>
                        <Card className="p-6 rounded-3xl bg-surface border-border/60">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                                        {resolvedMode === 'light' ? <Sun size={24} /> : <Moon size={24} />}
                                    </div>
                                    <div>
                                        <h3 className="font-bold">Theme Mode</h3>
                                        <p className="text-xs text-text-secondary">
                                            {mode === 'system'
                                                ? `Following device system (${resolvedMode === 'dark' ? 'Dark' : 'Light'})`
                                                : mode === 'dark'
                                                    ? 'Dark mode enabled'
                                                    : 'Light mode enabled'}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    {(['system', 'light', 'dark'] as const).map((option) => (
                                        <Button
                                            key={option}
                                            onClick={() => setTheme(option)}
                                            variant={mode === option ? 'primary' : 'outline'}
                                            size="sm"
                                            className="rounded-xl px-4 capitalize"
                                        >
                                            {option === 'system' ? 'System' : option === 'light' ? 'Light' : 'Dark'}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        </Card>
                    </section>

                    {/* Language */}
                    <section>
                        <h2 className="text-xs font-black uppercase tracking-widest text-text-secondary mb-4 ml-1">Language</h2>
                        <Card className="p-6 rounded-3xl bg-surface border-border/60">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                                        <Languages size={24} />
                                    </div>
                                    <div>
                                        <h3 className="font-bold">App Language</h3>
                                        <p className="text-xs text-text-secondary">Choose your preferred language</p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        onClick={() => changeLanguage('en')}
                                        variant={i18n.language.startsWith('en') ? 'primary' : 'outline'}
                                        size="sm"
                                        className="rounded-lg"
                                    >
                                        English
                                    </Button>
                                    <Button
                                        onClick={() => changeLanguage('fr')}
                                        variant={i18n.language.startsWith('fr') ? 'primary' : 'outline'}
                                        size="sm"
                                        className="rounded-lg"
                                    >
                                        Français
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    </section>

                    {/* Notifications */}
                    <section>
                        <h2 className="text-xs font-black uppercase tracking-widest text-text-secondary mb-4 ml-1">{t('notifications.title', 'Notifications')}</h2>
                        <Card className="p-6 rounded-3xl bg-surface border-border/60">
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                                            <Bell size={24} />
                                        </div>
                                        <div>
                                            <h3 className="font-bold">{t('settings.pushNotifications', 'Push Notifications')}</h3>
                                            <p className="text-xs text-text-secondary">{t('settings.pushNotificationsDesc', 'Receive notifications about orders and messages')}</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={pushNotifications}
                                        disabled={loadingPrefs}
                                        onClick={() => handleTogglePush(!pushNotifications)}
                                        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                            pushNotifications ? 'bg-primary' : 'bg-border'
                                        }`}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                                pushNotifications ? 'translate-x-5' : 'translate-x-0'
                                            }`}
                                        />
                                    </button>
                                </div>
                                <div className="pt-6 border-t border-border/50 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                                            <Mail size={24} />
                                        </div>
                                        <div>
                                            <h3 className="font-bold">{t('settings.emailNotifications', 'Email Notifications')}</h3>
                                            <p className="text-xs text-text-secondary">{t('settings.emailNotificationsDesc', 'Receive order updates via email')}</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={emailNotifications}
                                        disabled={loadingPrefs}
                                        onClick={() => handleToggleEmail(!emailNotifications)}
                                        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                            emailNotifications ? 'bg-primary' : 'bg-border'
                                        }`}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                                emailNotifications ? 'translate-x-5' : 'translate-x-0'
                                            }`}
                                        />
                                    </button>
                                </div>
                            </div>
                        </Card>
                    </section>

                    {/* Privacy & Security */}
                    <section>
                        <h2 className="text-xs font-black uppercase tracking-widest text-text-secondary mb-4 ml-1">Privacy & Security</h2>
                        <Card className="p-6 rounded-3xl bg-surface border-border/60">
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                                            <Shield size={24} />
                                        </div>
                                        <div>
                                            <h3 className="font-bold">Account Verification</h3>
                                            <p className="text-xs text-text-secondary">Manage your verified status</p>
                                        </div>
                                    </div>
                                    <Button variant="ghost" className="text-primary font-bold">Details</Button>
                                </div>
                                <div className="pt-6 border-t border-border/50 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                                            <Smartphone size={24} />
                                        </div>
                                        <div>
                                            <h3 className="font-bold">Active Devices</h3>
                                            <p className="text-xs text-text-secondary">Manage your logged in sessions</p>
                                        </div>
                                    </div>
                                    <Button variant="ghost" className="text-primary font-bold">Manage</Button>
                                </div>
                            </div>
                        </Card>
                    </section>
                </div>

                <div className="mt-12 text-center">
                    <p className="text-xs text-text-secondary">KASH v1.0.4. Professional Marketplace</p>
                </div>
            </div>
        </MainLayout>
    );
}
