/**
 * Ambassador Referral API Service
 * Handles ambassador referral stats and referrals list (Ambassadors only)
 */

import apiClient from './apiClient';
import { USER_ENDPOINTS } from './apiConstants';
import { handleAPIError } from './apiErrorHandler';

export interface ReferralData {
    totalEarnings: string;
    referralCode: string;
    totalReferrals: number;
    activeReferrals: number;
    commissionRate: number;
}

export interface ReferralUser {
    id: string;
    username: string;
    email: string;
    joinDate: string;
    totalEarnings: string;
    status: 'ACTIVE' | 'INACTIVE';
    isSeller?: boolean;
}

interface AmbassadorReferralsResponse {
    ambassador_code: string;
    commission_rate: number;
    total_referrals: number;
    referral_earnings: number;
    referrals: Array<{
        id: string;
        username: string;
        email: string;
        date_joined: string | null;
        is_seller: boolean;
    }>;
}

export const referralApi = {
    getAmbassadorDashboard: async (): Promise<{
        stats: ReferralData;
        referrals: ReferralUser[];
    }> => {
        try {
            const response = await apiClient.get<AmbassadorReferralsResponse>(USER_ENDPOINTS.REFERRALS);
            const data = response.data;
            const referrals: ReferralUser[] = (data.referrals || []).map((u) => ({
                id: u.id,
                username: u.username,
                email: u.email,
                joinDate: u.date_joined || new Date().toISOString(),
                totalEarnings: '',
                status: 'ACTIVE',
                isSeller: u.is_seller,
            }));

            return {
                stats: {
                    totalEarnings: String(data.referral_earnings || 0),
                    referralCode: data.ambassador_code || '',
                    totalReferrals: data.total_referrals || referrals.length,
                    activeReferrals: data.total_referrals || referrals.length,
                    commissionRate: data.commission_rate || 30,
                },
                referrals,
            };
        } catch (error: any) {
            throw handleAPIError(error, 'Get Ambassador Referrals');
        }
    },
};
