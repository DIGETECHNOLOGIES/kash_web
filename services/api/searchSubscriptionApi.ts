import apiClient from './apiClient';
import { SEARCH_SUBSCRIPTION_ENDPOINTS } from './apiConstants';
import { handleAPIError } from './apiErrorHandler';

export interface SearchSubscriptionStatus {
    visual_search: {
        free_used: number;
        free_limit: number;
        free_remaining: number;
        paid_remaining: number;
        is_unlimited: boolean;
        expires_at: string | null;
        tier: string;
    };
    whatsapp_search: {
        free_used: number;
        free_limit: number;
        free_remaining: number;
        paid_remaining: number;
        is_unlimited: boolean;
        expires_at: string | null;
        tier: string;
    };
    plans: {
        APP_VISUAL_SEARCH: Record<string, { name: string; searches: number; price: number; currency: string; description: string }>;
        WHATSAPP_SEARCH: Record<string, { name: string; searches: number; price: number; currency: string; description: string }>;
    };
}

export const searchSubscriptionApi = {
    getStatus: async (): Promise<SearchSubscriptionStatus> => {
        try {
            const res = await apiClient.get<SearchSubscriptionStatus>(SEARCH_SUBSCRIPTION_ENDPOINTS.STATUS);
            return res.data;
        } catch (error) {
            throw handleAPIError(error, 'Get Search Subscription Status');
        }
    },

    createOrder: async (data: {
        subscription_type: 'APP_VISUAL_SEARCH' | 'WHATSAPP_SEARCH';
        plan_code: string;
        phone_number?: string;
        redirect_url?: string;
    }): Promise<{
        status: string;
        direct_pay?: boolean;
        checkout_url?: string;
        trans_id?: string;
        transaction_reference?: string;
        message?: string;
        amount?: number;
    }> => {
        try {
            const res = await apiClient.post(SEARCH_SUBSCRIPTION_ENDPOINTS.SUBSCRIBE, data);
            return res.data;
        } catch (error) {
            throw handleAPIError(error, 'Create Search Subscription Order');
        }
    },

    verifyPayment: async (transId: string): Promise<{ status: string; message: string; sub_id?: number }> => {
        try {
            const res = await apiClient.get(SEARCH_SUBSCRIPTION_ENDPOINTS.VERIFY_PAYMENT(transId));
            return res.data;
        } catch (error) {
            throw handleAPIError(error, 'Verify Search Subscription Payment');
        }
    },
};
