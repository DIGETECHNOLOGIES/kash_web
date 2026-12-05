'use client';

import React, { useState } from 'react';
import { Store } from 'lucide-react';
import { formatImageUrl } from '@/utils/formatters';

interface ShopAvatarProps {
    name?: string;
    image?: string | null;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
    roundedClassName?: string;
    alt?: string;
}

const GRADIENTS = [
    'from-emerald-500 via-teal-600 to-emerald-800',
    'from-indigo-500 via-blue-600 to-indigo-800',
    'from-violet-500 via-purple-600 to-fuchsia-800',
    'from-amber-500 via-orange-600 to-amber-800',
    'from-rose-500 via-pink-600 to-rose-800',
    'from-cyan-500 via-sky-600 to-blue-800',
];

export function ShopAvatar({
    name = 'Shop',
    image,
    size = 'md',
    className = '',
    roundedClassName = 'rounded-2xl',
    alt,
}: ShopAvatarProps) {
    const [imageError, setImageError] = useState(false);

    // Pick a deterministic gradient based on shop name
    const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const gradient = GRADIENTS[hash % GRADIENTS.length];
    const initial = (name.trim().charAt(0) || 'S').toUpperCase();

    // Check if the image url is valid and not the default via.placeholder
    const isValidImage =
        !imageError &&
        Boolean(image) &&
        typeof image === 'string' &&
        image.trim() !== '' &&
        !image.includes('via.placeholder.com');

    const formattedUrl = isValidImage ? formatImageUrl(image) : null;

    // Size presets
    const sizeConfig = {
        sm: {
            container: 'h-10 w-10 text-base',
            iconSize: 12,
            badgeSize: 'h-3.5 w-3.5',
            badgePadding: 'p-0.5',
        },
        md: {
            container: 'h-20 w-20 text-2xl',
            iconSize: 14,
            badgeSize: 'h-5 w-5',
            badgePadding: 'p-1',
        },
        lg: {
            container: 'h-28 w-28 text-4xl',
            iconSize: 18,
            badgeSize: 'h-7 w-7',
            badgePadding: 'p-1.5',
        },
        xl: {
            container: 'h-32 w-32 text-5xl',
            iconSize: 20,
            badgeSize: 'h-8 w-8',
            badgePadding: 'p-1.5',
        },
    }[size];

    if (formattedUrl && !imageError) {
        return (
            <div
                className={`relative overflow-hidden flex-shrink-0 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark ${sizeConfig.container} ${roundedClassName} ${className}`}
            >
                <img
                    src={formattedUrl}
                    alt={alt || name}
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                />
            </div>
        );
    }

    // Designed Placeholder for shops without profile images
    return (
        <div
            className={`relative overflow-hidden flex-shrink-0 select-none shadow-inner bg-gradient-to-br ${gradient} ${sizeConfig.container} ${roundedClassName} ${className}`}
            title={name}
        >
            {/* Ambient pattern overlay */}
            <svg
                className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
            >
                <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
                <circle cx="50" cy="50" r="25" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M0 0 L100 100 M100 0 L0 100" stroke="currentColor" strokeWidth="1" opacity="0.3" />
            </svg>

            {/* Glowing radial light */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-white/20 pointer-events-none" />

            {/* Shop Initial in Center */}
            <div className="absolute inset-0 flex items-center justify-center text-white font-black italic tracking-tighter drop-shadow-md">
                {initial}
            </div>

            {/* Mini storefront badge in corner */}
            <div
                className={`absolute bottom-1 right-1 ${sizeConfig.badgeSize} ${sizeConfig.badgePadding} rounded-full bg-black/40 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-sm`}
            >
                <Store size={sizeConfig.iconSize} className="stroke-[2.5]" />
            </div>
        </div>
    );
}
