import { baseApi } from "@/integrations/base-api";
import {
  type AccountDeletionItem,
  type AccountDeletionReview,
  type AccountDeletionStatus,
  ACCOUNT_DELETION_ADMIN_BASE as BASE,
} from "@/integrations/shared";

export const accountDeletionAdminApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listAccountDeletions: build.query<AccountDeletionItem[], { status?: AccountDeletionStatus } | void>({
      query: (params) => ({ url: BASE, method: "GET", params: { limit: 100, ...(params ?? {}) } }),
      providesTags: [{ type: "AccountDeletion" as const, id: "LIST" }],
    }),
    getAccountDeletion: build.query<AccountDeletionReview, string>({
      query: (id) => ({ url: `${BASE}/${id}`, method: "GET" }),
      providesTags: (_r, _e, id) => [{ type: "AccountDeletion" as const, id }],
    }),
    fulfillAccountDeletion: build.mutation<unknown, { id: string; note?: string; acknowledge_balances: boolean }>({
      query: ({ id, ...body }) => ({ url: `${BASE}/${id}/fulfill`, method: "POST", body }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "AccountDeletion" as const, id: "LIST" },
        { type: "AccountDeletion" as const, id },
      ],
    }),
    rejectAccountDeletion: build.mutation<unknown, { id: string; note: string }>({
      query: ({ id, ...body }) => ({ url: `${BASE}/${id}/reject`, method: "POST", body }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "AccountDeletion" as const, id: "LIST" },
        { type: "AccountDeletion" as const, id },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useListAccountDeletionsQuery,
  useGetAccountDeletionQuery,
  useFulfillAccountDeletionMutation,
  useRejectAccountDeletionMutation,
} = accountDeletionAdminApi;
