export interface AuthUser {
  userId: number;
  username: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  userId: number;
  username: string;
  email: string;
  role: string;
  expiresIn: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
  errorCode?: string;
}

export interface JwtPayload {
  sub: string;       // username (Spring Security subject)
  userId: number;
  email: string;
  role: string;
  iat: number;
  exp: number;
}

// ── Wallet & Transaction Types ─────────────────────────────────────────────
export interface WalletDto {
  id: number;
  userId: number;
  walletNumber: string;
  balance: number;
  currency: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionDto {
  id: number;
  transactionId: string;
  senderUserId: number;
  receiverUserId: number;
  amount: number;
  currency: string;
  type: 'TRANSFER' | 'PAYMENT' | 'ADD_MONEY';
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  description: string;
  createdAt: string;
  completedAt?: string;
}

export interface AddMoneyRequest {
  amount: number;
  description?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface UserDto {
  id: number;
  username: string;
  email: string;
  fullName: string;
  phone?: string;
  role: string;
  active: boolean;
  createdAt: string;
}

export interface TransferRequest {
  receiverUserId: number;
  amount: number;
  description?: string;
}

export interface PaymentRequest {
  merchantUserId: number;
  amount: number;
  description: string;
}

export type TxnFilter = 'ALL' | 'TRANSFER' | 'PAYMENT' | 'ADD_MONEY' | 'SENT' | 'RECEIVED';
