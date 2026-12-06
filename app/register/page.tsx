'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
    Mail,
    Lock,
    User,
    Phone,
    MapPin,
    ArrowRight,
    ArrowLeft,
    ShieldCheck,
    CheckCircle2,
    Eye,
    EyeOff,
    Gift,
    HelpCircle,
    UserCheck,
    UserX,
    Sparkles,
} from 'lucide-react';
import { authApi } from '@/services/api/authApi';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { isValidCameroonPhone } from '@/utils/phone';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { AppleSignInButton } from '@/components/auth/AppleSignInButton';

// Step definitions
// 1: Email
// 2: Username / Full Name
// 3: Phone
// 4: Location
// 5: Password & Confirm
// 6: Referral Question (Yes/No)
// 7: Referral Code (if Yes)
// 8: Review & Terms

function RegisterForm() {
    const { t } = useTranslation();
    const router = useRouter();
    const searchParams = useSearchParams();

    // Form state
    const [step, setStep] = useState(1);
    const [direction, setDirection] = useState<'forward' | 'backward'>('forward');

    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [number, setNumber] = useState('');
    const [location, setLocation] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Referral state
    const [wasReferred, setWasReferred] = useState<boolean | null>(null);
    const [referralCode, setReferralCode] = useState('');

    const [termsAccepted, setTermsAccepted] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    // Read referral query if present
    useEffect(() => {
        const queryRef = searchParams.get('referral_code') || searchParams.get('ref');
        if (queryRef) {
            setReferralCode(queryRef);
            setWasReferred(true);
        }
    }, [searchParams]);

    // Validation helpers
    const validateStep = (currentStep: number): boolean => {
        setError(null);
        if (currentStep === 1) {
            const trimmed = email.trim();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!trimmed) {
                setError(t('auth.emailRequired', 'Email is required'));
                return false;
            }
            if (!emailRegex.test(trimmed)) {
                setError(t('auth.invalidEmail', 'Invalid email address'));
                return false;
            }
            return true;
        }

        if (currentStep === 2) {
            const trimmed = username.trim();
            if (!trimmed) {
                setError(t('auth.usernameRequired', 'Full name is required'));
                return false;
            }
            if (trimmed.length < 3) {
                setError(t('auth.usernameLength', 'Username must be at least 3 characters'));
                return false;
            }
            return true;
        }

        if (currentStep === 3) {
            const trimmed = number.trim();
            if (!trimmed) {
                setError(t('auth.phoneNumberRequired', 'Phone number is required'));
                return false;
            }
            if (!isValidCameroonPhone(trimmed)) {
                setError(t('auth.invalidCameroonPhone', 'Please enter a valid Cameroon phone number (e.g. 6XXXXXXXX or +237 6XXXXXXXX)'));
                return false;
            }
            return true;
        }

        if (currentStep === 4) {
            const trimmed = location.trim();
            if (!trimmed) {
                setError(t('auth.locationRequired', 'Location is required'));
                return false;
            }
            return true;
        }

        if (currentStep === 5) {
            if (!password) {
                setError(t('auth.passwordRequired', 'Password is required'));
                return false;
            }
            if (password.length < 8) {
                setError(t('auth.passwordMinLength', 'Password must be at least 8 characters'));
                return false;
            }
            if (!confirmPassword) {
                setError(t('auth.confirmPasswordRequired', 'Please confirm your password'));
                return false;
            }
            if (password !== confirmPassword) {
                setError(t('auth.passwordsDoNotMatch', 'Passwords do not match'));
                return false;
            }
            return true;
        }

        if (currentStep === 6) {
            if (wasReferred === null) {
                setError(t('auth.selectReferralOption', 'Please choose whether you were referred by someone'));
                return false;
            }
            return true;
        }

        if (currentStep === 7) {
            // Optional referral code when step 7 is reached
            return true;
        }

        if (currentStep === 8) {
            if (!termsAccepted) {
                setError(t('auth.termsRequired', 'You must agree to the terms and privacy policy'));
                return false;
            }
            return true;
        }

        return true;
    };

    const handleNext = () => {
        if (!validateStep(step)) return;

        setDirection('forward');
        if (step === 6) {
            if (wasReferred) {
                setStep(7);
            } else {
                setStep(8);
            }
        } else if (step === 7) {
            setStep(8);
        } else if (step < 8) {
            setStep((prev) => prev + 1);
        }
    };

    const handleBack = () => {
        setError(null);
        setDirection('backward');
        if (step === 8) {
            if (wasReferred) {
                setStep(7);
            } else {
                setStep(6);
            }
        } else if (step === 7) {
            setStep(6);
        } else if (step > 1) {
            setStep((prev) => prev - 1);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (step === 8) {
                handleSubmitRegistration();
            } else {
                handleNext();
            }
        }
    };

    const handleSubmitRegistration = async () => {
        if (!validateStep(8)) return;

        setIsLoading(true);
        setError(null);
        try {
            await authApi.register({
                email: email.trim().toLowerCase(),
                username: username.trim(),
                number: number.trim(),
                location: location.trim(),
                password,
                password2: confirmPassword,
                ...(wasReferred && referralCode.trim() ? { referral_code: referralCode.trim().toUpperCase() } : {}),
            });

            const redirectParam = searchParams.get('redirect');
            const redirectQuery = redirectParam ? `&redirect=${encodeURIComponent(redirectParam)}` : '';
            setIsSuccess(true);
            setTimeout(() => {
                router.push(`/verify-otp?email=${encodeURIComponent(email.trim().toLowerCase())}${redirectQuery}`);
            }, 1800);
        } catch (err: any) {
            setError(err.message || 'Registration failed. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    // Calculate total display steps
    const totalSteps = wasReferred ? 8 : 7;
    const currentDisplayStep = step > 7 && !wasReferred ? 7 : step;
    const progressPercent = Math.round((currentDisplayStep / totalSteps) * 100);

    const slideVariants: Variants = {
        enter: (dir: 'forward' | 'backward') => ({
            x: dir === 'forward' ? 40 : -40,
            opacity: 0,
        }),
        center: {
            x: 0,
            opacity: 1,
            transition: { duration: 0.25, ease: 'easeOut' as const },
        },
        exit: (dir: 'forward' | 'backward') => ({
            x: dir === 'forward' ? -40 : 40,
            opacity: 0,
            transition: { duration: 0.2, ease: 'easeIn' as const },
        }),
    };

    if (isSuccess) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-4 text-center">
                <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-md w-full">
                    <div className="bg-primary/10 p-6 rounded-full inline-block mb-6">
                        <CheckCircle2 size={64} className="text-primary" />
                    </div>
                    <h1 className="text-3xl font-black mb-3">{t('auth.registeredSuccess', 'Registration Successful!')}</h1>
                    <p className="text-text-secondary leading-relaxed">
                        {t('auth.stepEmailSubtitle', 'We will send you a verification code to confirm your account.')}
                    </p>
                    <div className="mt-6 flex justify-center">
                        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden py-12">
            {/* Ambient background glows */}
            <div className="absolute top-0 left-0 w-full h-full opacity-15 pointer-events-none">
                <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-primary rounded-full blur-[140px]" />
                <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-accent/30 rounded-full blur-[120px]" />
            </div>

            <div className="w-full max-w-lg z-10">
                {/* Header */}
                <div className="text-center mb-6">
                    <Link href="/" className="text-4xl font-black text-primary italic tracking-tighter inline-block hover:scale-105 transition-transform">
                        KASH
                    </Link>
                    <p className="text-xs text-text-secondary mt-1">
                        {t('auth.haveAccount', 'Already have an account?')}{' '}
                        <Link href={searchParams.get('redirect') ? `/login?redirect=${encodeURIComponent(searchParams.get('redirect')!)}` : '/login'} className="text-primary font-bold hover:underline">
                            {t('auth.signIn', 'Sign In')}
                        </Link>
                    </p>
                </div>

                {/* Main Card */}
                <Card className="p-8 shadow-2xl border-white/20 glass rounded-[2.5rem] relative">
                    {/* Progress Bar & Step Indicator */}
                    <div className="mb-6">
                        <div className="flex items-center justify-between text-xs font-bold text-text-secondary mb-2">
                            <span className="uppercase tracking-widest text-[11px] text-primary">
                                {t('auth.stepOf', { current: currentDisplayStep, total: totalSteps })}
                            </span>
                            <span className="text-[11px] font-mono">{progressPercent}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
                            <motion.div
                                className="h-full bg-primary"
                                initial={{ width: 0 }}
                                animate={{ width: `${progressPercent}%` }}
                                transition={{ duration: 0.3 }}
                            />
                        </div>
                    </div>

                    {/* Global Error Banner */}
                    <AnimatePresence>
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                className="bg-error/10 border border-error/20 text-error text-xs p-3.5 rounded-xl flex items-center gap-2 mb-6 font-semibold"
                            >
                                <ShieldCheck size={16} className="shrink-0" />
                                <span>{error}</span>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Step Content Container */}
                    <div className="min-h-[260px] flex flex-col justify-center" onKeyDown={handleKeyDown}>
                        <AnimatePresence mode="wait" custom={direction}>
                            {/* STEP 1: EMAIL */}
                            {step === 1 && (
                                <motion.div
                                    key="step-1"
                                    custom={direction}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    className="space-y-4"
                                >
                                    <div>
                                        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                                            <Mail size={24} />
                                        </div>
                                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                                            {t('auth.stepEmailTitle', "What's your email address?")}
                                        </h2>
                                        <p className="text-xs text-text-secondary mt-1">
                                            {t('auth.stepEmailSubtitle', 'We will send you a verification code to confirm your account.')}
                                        </p>
                                    </div>

                                    <div className="pt-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary block mb-1.5 ml-1">
                                            {t('auth.email', 'Email Address')}
                                        </label>
                                        <div className="relative group">
                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary group-focus-within:text-primary transition-colors" />
                                            <input
                                                type="email"
                                                autoFocus
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                placeholder="name@example.com"
                                                className="w-full h-13 rounded-2xl bg-background border border-border pl-12 pr-4 text-base focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium"
                                            />
                                        </div>
                                    </div>

                                    <div className="relative flex items-center justify-center my-4">
                                        <div className="border-t border-border w-full" />
                                        <span className="bg-surface px-3 text-[10px] font-bold tracking-wider uppercase text-text-secondary absolute">
                                            {t('common.or', 'OR')}
                                        </span>
                                    </div>

                                    <div className="space-y-2.5">
                                        <GoogleSignInButton text="Sign up with Google" referralCode={referralCode || undefined} />
                                        <AppleSignInButton text="Sign up with Apple" referralCode={referralCode || undefined} />
                                    </div>

                                    <p className="text-center text-sm text-text-secondary pt-2">
                                        {t('auth.haveAccount', 'Already have an account?')}{' '}
                                        <Link
                                            href={searchParams.get('redirect') ? `/login?redirect=${encodeURIComponent(searchParams.get('redirect')!)}` : '/login'}
                                            className="text-primary font-bold hover:underline"
                                        >
                                            {t('common.login', 'Login')}
                                        </Link>
                                    </p>
                                </motion.div>
                            )}

                            {/* STEP 2: USERNAME / FULL NAME */}
                            {step === 2 && (
                                <motion.div
                                    key="step-2"
                                    custom={direction}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    className="space-y-4"
                                >
                                    <div>
                                        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                                            <User size={24} />
                                        </div>
                                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                                            {t('auth.stepNameTitle', "What's your full name?")}
                                        </h2>
                                        <p className="text-xs text-text-secondary mt-1">
                                            {t('auth.stepNameSubtitle', 'This will appear on your KASH profile and orders.')}
                                        </p>
                                    </div>

                                    <div className="pt-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary block mb-1.5 ml-1">
                                            {t('auth.username', 'Full Name / Username')}
                                        </label>
                                        <div className="relative group">
                                            <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary group-focus-within:text-primary transition-colors" />
                                            <input
                                                type="text"
                                                autoFocus
                                                value={username}
                                                onChange={(e) => setUsername(e.target.value)}
                                                placeholder="John Doe"
                                                className="w-full h-13 rounded-2xl bg-background border border-border pl-12 pr-4 text-base focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium"
                                            />
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {/* STEP 3: PHONE NUMBER */}
                            {step === 3 && (
                                <motion.div
                                    key="step-3"
                                    custom={direction}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    className="space-y-4"
                                >
                                    <div>
                                        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                                            <Phone size={24} />
                                        </div>
                                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                                            {t('auth.stepPhoneTitle', "What's your phone number?")}
                                        </h2>
                                        <p className="text-xs text-text-secondary mt-1">
                                            {t('auth.stepPhoneSubtitle', 'Used for order updates, receipts, and delivery.')}
                                        </p>
                                    </div>

                                    <div className="pt-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary block mb-1.5 ml-1">
                                            {t('auth.phoneNumber', 'Phone Number')}
                                        </label>
                                        <div className="relative group">
                                            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary group-focus-within:text-primary transition-colors" />
                                            <input
                                                type="tel"
                                                autoFocus
                                                value={number}
                                                onChange={(e) => setNumber(e.target.value)}
                                                placeholder="670000000 or +237 6XXXXXXXX"
                                                className="w-full h-13 rounded-2xl bg-background border border-border pl-12 pr-4 text-base focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium"
                                            />
                                        </div>
                                        <p className="text-[11px] text-text-secondary mt-2 ml-1 flex items-center gap-1.5 font-medium">
                                            <span>🇨🇲</span>
                                            <span>{t('auth.cameroonPhoneHint', 'Must be a 9-digit Cameroon phone number (+237)')}</span>
                                        </p>
                                    </div>
                                </motion.div>
                            )}

                            {/* STEP 4: LOCATION */}
                            {step === 4 && (
                                <motion.div
                                    key="step-4"
                                    custom={direction}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    className="space-y-4"
                                >
                                    <div>
                                        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                                            <MapPin size={24} />
                                        </div>
                                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                                            {t('auth.stepLocationTitle', 'Where are you located?')}
                                        </h2>
                                        <p className="text-xs text-text-secondary mt-1">
                                            {t('auth.stepLocationSubtitle', 'Helps connect you with local stores and fast delivery.')}
                                        </p>
                                    </div>

                                    <div className="pt-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary block mb-1.5 ml-1">
                                            {t('auth.location', 'City / Location')}
                                        </label>
                                        <div className="relative group">
                                            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary group-focus-within:text-primary transition-colors" />
                                            <input
                                                type="text"
                                                autoFocus
                                                value={location}
                                                onChange={(e) => setLocation(e.target.value)}
                                                placeholder="Douala, Yaoundé..."
                                                className="w-full h-13 rounded-2xl bg-background border border-border pl-12 pr-4 text-base focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium"
                                            />
                                        </div>

                                        {/* Quick location chips */}
                                        <div className="flex flex-wrap gap-2 mt-3">
                                            {['Douala', 'Yaoundé', 'Bafoussam', 'Buea', 'Limbe'].map((city) => (
                                                <button
                                                    key={city}
                                                    type="button"
                                                    onClick={() => setLocation(city)}
                                                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                                                        location.toLowerCase() === city.toLowerCase()
                                                            ? 'bg-primary text-white border-primary'
                                                            : 'bg-background hover:bg-surface-hover border-border text-text-secondary'
                                                    }`}
                                                >
                                                    {city}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {/* STEP 5: PASSWORD */}
                            {step === 5 && (
                                <motion.div
                                    key="step-5"
                                    custom={direction}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    className="space-y-4"
                                >
                                    <div>
                                        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                                            <Lock size={24} />
                                        </div>
                                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                                            {t('auth.stepPasswordTitle', 'Create a secure password')}
                                        </h2>
                                        <p className="text-xs text-text-secondary mt-1">
                                            {t('auth.stepPasswordSubtitle', 'Must be at least 8 characters with letters and numbers.')}
                                        </p>
                                    </div>

                                    <div className="space-y-3 pt-2">
                                        <div>
                                            <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary block mb-1.5 ml-1">
                                                {t('auth.password', 'Password')}
                                            </label>
                                            <div className="relative group">
                                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary group-focus-within:text-primary transition-colors" />
                                                <input
                                                    type={showPassword ? 'text' : 'password'}
                                                    autoFocus
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                    placeholder="••••••••"
                                                    className="w-full h-13 rounded-2xl bg-background border border-border pl-12 pr-12 text-base focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary hover:text-foreground transition-colors"
                                                >
                                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                                </button>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary block mb-1.5 ml-1">
                                                {t('auth.confirmPassword', 'Confirm Password')}
                                            </label>
                                            <div className="relative group">
                                                <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary group-focus-within:text-primary transition-colors" />
                                                <input
                                                    type={showConfirmPassword ? 'text' : 'password'}
                                                    value={confirmPassword}
                                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                                    placeholder="••••••••"
                                                    className="w-full h-13 rounded-2xl bg-background border border-border pl-12 pr-12 text-base focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary hover:text-foreground transition-colors"
                                                >
                                                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {/* STEP 6: REFERRAL QUESTION (YES / NO) */}
                            {step === 6 && (
                                <motion.div
                                    key="step-6"
                                    custom={direction}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    className="space-y-4"
                                >
                                    <div>
                                        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                                            <Gift size={24} />
                                        </div>
                                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                                            {t('auth.stepReferralQuestionTitle', 'Were you referred by an Ambassador?')}
                                        </h2>
                                        <p className="text-xs text-text-secondary mt-1">
                                            If a KASH Ambassador shared their KA code with you, enter it here or skip.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 pt-3">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setWasReferred(true);
                                                setError(null);
                                                setDirection('forward');
                                                setStep(7);
                                            }}
                                            className={`p-4 rounded-2xl border-2 text-left flex items-center justify-between transition-all group cursor-pointer ${
                                                wasReferred === true
                                                    ? 'border-primary bg-primary/10 shadow-md'
                                                    : 'border-border bg-background hover:border-primary/50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2.5 rounded-xl ${wasReferred === true ? 'bg-primary text-white' : 'bg-surface text-primary group-hover:scale-105'} transition-all`}>
                                                    <UserCheck size={20} />
                                                </div>
                                                <div>
                                                    <div className="font-bold text-sm text-foreground">
                                                        {t('auth.referredYes', 'Yes, I have a referral code')}
                                                    </div>
                                                    <div className="text-[11px] text-text-secondary">
                                                        Enter the Ambassador code (e.g. KA123456)
                                                    </div>
                                                </div>
                                            </div>
                                            <ArrowRight size={18} className="text-primary group-hover:translate-x-1 transition-transform" />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setWasReferred(false);
                                                setReferralCode('');
                                                setError(null);
                                                setDirection('forward');
                                                setStep(8);
                                            }}
                                            className={`p-4 rounded-2xl border-2 text-left flex items-center justify-between transition-all group cursor-pointer ${
                                                wasReferred === false
                                                    ? 'border-primary bg-primary/10 shadow-md'
                                                    : 'border-border bg-background hover:border-primary/50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2.5 rounded-xl ${wasReferred === false ? 'bg-primary text-white' : 'bg-surface text-text-secondary group-hover:scale-105'} transition-all`}>
                                                    <UserX size={20} />
                                                </div>
                                                <div>
                                                    <div className="font-bold text-sm text-foreground">
                                                        {t('auth.referredNo', 'No, skip for now')}
                                                    </div>
                                                    <div className="text-[11px] text-text-secondary">
                                                        Continue without a referral code
                                                    </div>
                                                </div>
                                            </div>
                                            <ArrowRight size={18} className="text-text-secondary group-hover:translate-x-1 transition-transform" />
                                        </button>
                                    </div>
                                </motion.div>
                            )}

                            {/* STEP 7: REFERRAL CODE INPUT (Only if Yes was chosen) */}
                            {step === 7 && (
                                <motion.div
                                    key="step-7"
                                    custom={direction}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    className="space-y-4"
                                >
                                    <div>
                                        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                                            <Gift size={24} />
                                        </div>
                                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                                            {t('auth.stepReferralCodeTitle', 'Enter Ambassador Code')}
                                        </h2>
                                        <p className="text-xs text-text-secondary mt-1">
                                            Enter the unique 6-digit Ambassador code starting with KA (e.g. KA123456).
                                        </p>
                                    </div>

                                    <div className="pt-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary block mb-1.5 ml-1">
                                            {t('auth.referralCode', 'Ambassador Referral Code')}
                                        </label>
                                        <div className="relative group">
                                            <Gift className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-text-secondary group-focus-within:text-primary transition-colors" />
                                            <input
                                                type="text"
                                                autoFocus
                                                value={referralCode}
                                                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                                                placeholder="KA123456"
                                                className="w-full h-13 rounded-2xl bg-background border border-border pl-12 pr-4 text-base focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium uppercase tracking-wider"
                                            />
                                        </div>
                                        <p className="text-[11px] text-text-secondary mt-2 ml-1">
                                            {t('auth.optionalField', 'Optional: Leave blank to skip.')}
                                        </p>
                                    </div>
                                </motion.div>
                            )}

                            {/* STEP 8: REVIEW & TERMS */}
                            {step === 8 && (
                                <motion.div
                                    key="step-8"
                                    custom={direction}
                                    variants={slideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    className="space-y-4"
                                >
                                    <div>
                                        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                                            <Sparkles size={24} />
                                        </div>
                                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                                            {t('auth.stepReviewTitle', 'Review & Complete')}
                                        </h2>
                                        <p className="text-xs text-text-secondary mt-1">
                                            {t('auth.stepReviewSubtitle', 'Confirm your information and accept our terms to create your account.')}
                                        </p>
                                    </div>

                                    {/* Summary card */}
                                    <div className="bg-surface/50 border border-border/60 rounded-2xl p-4 space-y-2 text-xs">
                                        <div className="flex justify-between items-center py-1 border-b border-border/40">
                                            <span className="text-text-secondary">{t('auth.email', 'Email')}</span>
                                            <span className="font-semibold text-foreground truncate max-w-[200px]">{email}</span>
                                        </div>
                                        <div className="flex justify-between items-center py-1 border-b border-border/40">
                                            <span className="text-text-secondary">{t('auth.username', 'Name')}</span>
                                            <span className="font-semibold text-foreground">{username}</span>
                                        </div>
                                        <div className="flex justify-between items-center py-1 border-b border-border/40">
                                            <span className="text-text-secondary">{t('auth.phoneNumber', 'Phone')}</span>
                                            <span className="font-semibold text-foreground">{number}</span>
                                        </div>
                                        <div className="flex justify-between items-center py-1 border-b border-border/40">
                                            <span className="text-text-secondary">{t('auth.location', 'Location')}</span>
                                            <span className="font-semibold text-foreground">{location}</span>
                                        </div>
                                        {wasReferred && referralCode && (
                                            <div className="flex justify-between items-center py-1">
                                                <span className="text-text-secondary">{t('auth.referralCode', 'Referral Code')}</span>
                                                <span className="font-bold text-primary uppercase">{referralCode}</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Terms checkbox */}
                                    <div className="flex items-start gap-3 pt-2">
                                        <input
                                            type="checkbox"
                                            id="terms"
                                            checked={termsAccepted}
                                            onChange={(e) => setTermsAccepted(e.target.checked)}
                                            className="accent-primary h-5 w-5 rounded border-border mt-0.5 shrink-0 cursor-pointer"
                                        />
                                        <label htmlFor="terms" className="text-xs text-text-secondary leading-snug cursor-pointer select-none">
                                            {t('auth.termsAgree', 'I agree to the Terms of Service and Privacy Policy')}
                                        </label>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Navigation Buttons */}
                    <div className="flex items-center justify-between gap-3 mt-8 pt-4 border-t border-border/50">
                        {step > 1 ? (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleBack}
                                className="rounded-2xl h-12 px-5 text-sm font-semibold flex items-center gap-1.5"
                            >
                                <ArrowLeft size={16} />
                                {t('common.back', 'Back')}
                            </Button>
                        ) : (
                            <div />
                        )}

                        {step === 8 ? (
                            <Button
                                type="button"
                                onClick={handleSubmitRegistration}
                                isLoading={isLoading}
                                className="rounded-2xl h-12 px-7 text-sm font-bold shadow-lg shadow-primary/25 ml-auto flex items-center gap-2"
                            >
                                {t('auth.createAccount', 'Create Account')}
                                <ArrowRight size={16} />
                            </Button>
                        ) : step !== 6 ? (
                            <Button
                                type="button"
                                onClick={handleNext}
                                className="rounded-2xl h-12 px-7 text-sm font-bold shadow-md shadow-primary/20 ml-auto flex items-center gap-2"
                            >
                                {t('common.next', 'Next')}
                                <ArrowRight size={16} />
                            </Button>
                        ) : null}
                    </div>
                </Card>
            </div>
        </div>
    );
}

export default function RegisterPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-text-secondary">Loading...</div>}>
            <RegisterForm />
        </Suspense>
    );
}
