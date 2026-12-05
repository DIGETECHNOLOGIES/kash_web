import apiClient from './apiClient';
import { TERMS_ENDPOINTS } from './apiConstants';

export interface TermItem {
    id: number;
    title: string;
    body: string;
    order: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface TermsResponse {
    last_updated: string;
    count: number;
    results: TermItem[];
    terms: TermItem[];
}

export const termsApi = {
    getTerms: async (): Promise<TermsResponse> => {
        const response = await apiClient.get<TermsResponse>(TERMS_ENDPOINTS.GET_TERMS);
        return response.data;
    },
};
