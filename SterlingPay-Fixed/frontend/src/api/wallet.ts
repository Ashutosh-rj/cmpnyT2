import client from './client';
import type {
  ApiResponse,
  WalletDto,
  AddMoneyRequest,
  TransactionDto,
  PageResponse,
  UserDto,
  TransferRequest,
  PaymentRequest,
} from '../types';

export const walletApi = {
  /** GET /wallet/my-wallet */
  getMyWallet: () =>
    client.get<ApiResponse<WalletDto>>('/wallet/my-wallet').then((r) => r.data),

  /** POST /wallet/create/{userId} */
  createWallet: (userId: number) =>
    client.post<ApiResponse<WalletDto>>(`/wallet/create/${userId}`).then((r) => r.data),

  /** POST /wallet/add-money */
  addMoney: (data: AddMoneyRequest) =>
    client.post<ApiResponse<WalletDto>>('/wallet/add-money', data).then((r) => r.data),
};

export const transactionApi = {
  /** GET /transactions/my-history?page&size */
  getMyHistory: (page = 0, size = 10) =>
    client
      .get<ApiResponse<PageResponse<TransactionDto>>>('/transactions/my-history', {
        params: { page, size },
      })
      .then((r) => r.data),

  /** GET /transactions/{transactionId} */
  getById: (transactionId: string) =>
    client
      .get<ApiResponse<TransactionDto>>(`/transactions/${transactionId}`)
      .then((r) => r.data),

  /** POST /transactions/transfer */
  transfer: (data: TransferRequest) =>
    client.post<ApiResponse<TransactionDto>>('/transactions/transfer', data).then((r) => r.data),

  /** POST /transactions/payment */
  payment: (data: PaymentRequest) =>
    client.post<ApiResponse<TransactionDto>>('/transactions/payment', data).then((r) => r.data),
};

export const userApi = {
  /** GET /users/by-username/{username} */
  getByUsername: (username: string) =>
    client
      .get<ApiResponse<UserDto>>(`/users/by-username/${username}`)
      .then((r) => r.data),

  /** GET /users/{id} */
  getById: (id: number) =>
    client.get<ApiResponse<UserDto>>(`/users/${id}`).then((r) => r.data),
};
