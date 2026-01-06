// Enums
export enum UserRole {
  FARMER = 'FARMER',
  ADMIN = 'ADMIN',
  INVESTOR = 'INVESTOR',
}

export enum FundStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  DISBURSED = 'DISBURSED',
  COMPLETED = 'COMPLETED',
}

export enum ExpenseCategory {
  SEEDS = 'SEEDS',
  FERTILIZER = 'FERTILIZER',
  PESTICIDES = 'PESTICIDES',
  LABOR = 'LABOR',
  EQUIPMENT = 'EQUIPMENT',
  IRRIGATION = 'IRRIGATION',
  TRANSPORT = 'TRANSPORT',
  OTHER = 'OTHER',
}

export enum IrrigationType {
  RAINFED = 'RAINFED',
  DRIP = 'DRIP',
  SPRINKLER = 'SPRINKLER',
  RIVER = 'RIVER',
  OTHER = 'OTHER',
}

export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export enum AdvisoryType {
  PEST = 'PEST',
  DISEASE = 'DISEASE',
  BEST_PRACTICE = 'BEST_PRACTICE',
}

export enum NotificationChannel {
  IN_APP = 'IN_APP',
  SMS = 'SMS',
}

export enum NotificationStatus {
  QUEUED = 'QUEUED',
  SENT = 'SENT',
  FAILED = 'FAILED',
}

// User types
export interface User {
  id: string;
  email?: string;
  phone?: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthResponse {
  token: string;
  user: Omit<User, 'passwordHash'>;
}

// Farm Profile types
export interface FarmerProfile {
  id: string;
  userId: string;
  region: string;
  district: string;
  sector: string;
  gpsLat?: number;
  gpsLon?: number;
  farmSizeHa: number;
  irrigationType: IrrigationType;
  createdAt: Date;
  updatedAt: Date;
}

export interface Plot {
  id: string;
  profileId: string;
  areaHa: number;
  soilType: string;
  lastCrop?: string;
  createdAt: Date;
}

// Season types
export interface Season {
  id: string;
  name: string;
  startMonthDay: string; // Format: "MM-DD"
  endMonthDay: string; // Format: "MM-DD"
}

// Crop types
export interface Crop {
  id: string;
  name: string;
  variety?: string;
  daysToMaturity: number;
}

export interface CropRule {
  id: string;
  seasonId: string;
  region: string;
  cropId: string;
  recommended: boolean;
  riskLevel: RiskLevel;
  notes?: string;
  crop?: Crop;
  season?: Season;
}

// Recommendation types
export interface RecommendedCrop {
  cropId: string;
  cropName: string;
  variety?: string;
  riskLevel: RiskLevel;
  daysToMaturity: number;
  notes?: string;
}

export interface Recommendation {
  id: string;
  profileId: string;
  seasonId: string;
  createdAt: Date;
  topCrops: RecommendedCrop[];
  confidence: number;
  season?: Season;
}

// Task Plan types
export interface TaskPlan {
  id: string;
  recommendationId: string;
  cropId: string;
  weekNumber: number;
  taskName: string;
  instructions: string;
  dueDate: Date;
  crop?: Crop;
}

// Advisory types
export interface Advisory {
  id: string;
  adminUserId: string;
  type: AdvisoryType;
  title: string;
  content: string;
  region?: string;
  issuedAt: Date;
  publishedAt?: Date;
}

// Notification types
export interface NotificationLog {
  id: string;
  userId: string;
  channel: NotificationChannel;
  status: NotificationStatus;
  message: string;
  scheduledFor: Date;
  sentAt?: Date;
  relatedAdvisoryId?: string;
  relatedTaskPlanId?: string;
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
