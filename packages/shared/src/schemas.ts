import { z } from 'zod';
import { UserRole, IrrigationType, RiskLevel, AdvisoryType, NotificationChannel } from './types';

// Auth schemas
export const registerSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().min(10).max(15).optional(),
  password: z.string().min(6).max(100),
  role: z.nativeEnum(UserRole).default(UserRole.FARMER),
}).refine((data) => data.email || data.phone, {
  message: 'Either email or phone is required',
});

export const loginSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().min(10).max(15).optional(),
  password: z.string().min(1),
}).refine((data) => data.email || data.phone, {
  message: 'Either email or phone is required',
});

// Farm Profile schemas
export const farmerProfileSchema = z.object({
  region: z.string().min(1).max(100),
  district: z.string().min(1).max(100),
  sector: z.string().min(1).max(100),
  gpsLat: z.number().min(-90).max(90).optional(),
  gpsLon: z.number().min(-180).max(180).optional(),
  farmSizeHa: z.number().positive().max(10000),
  irrigationType: z.nativeEnum(IrrigationType),
});

export const updateFarmerProfileSchema = farmerProfileSchema.partial();

// Plot schemas
export const plotSchema = z.object({
  areaHa: z.number().positive().max(10000),
  soilType: z.string().min(1).max(50),
  lastCrop: z.string().max(100).optional(),
});

// Season schemas
export const seasonSchema = z.object({
  name: z.string().min(1).max(50),
  startMonthDay: z.string().regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, 'Format: MM-DD'),
  endMonthDay: z.string().regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, 'Format: MM-DD'),
});

// Crop schemas
export const cropSchema = z.object({
  name: z.string().min(1).max(100),
  variety: z.string().max(100).optional(),
  daysToMaturity: z.number().int().positive().max(365),
});

// Crop Rule schemas
export const cropRuleSchema = z.object({
  seasonId: z.string().uuid(),
  region: z.string().min(1).max(100),
  cropId: z.string().uuid(),
  recommended: z.boolean(),
  riskLevel: z.nativeEnum(RiskLevel),
  notes: z.string().max(500).optional(),
});

// Advisory schemas
export const advisorySchema = z.object({
  type: z.nativeEnum(AdvisoryType),
  title: z.string().min(1).max(200),
  content: z.string().min(1).max(2000),
  region: z.string().max(100).optional(),
});

// Recommendation request schema
export const generateRecommendationSchema = z.object({
  planStartDate: z.string().datetime().optional(),
});

// Notification schemas
export const markNotificationSentSchema = z.object({
  channel: z.nativeEnum(NotificationChannel).optional(),
});

// Export types inferred from schemas
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type FarmerProfileInput = z.infer<typeof farmerProfileSchema>;
export type UpdateFarmerProfileInput = z.infer<typeof updateFarmerProfileSchema>;
export type PlotInput = z.infer<typeof plotSchema>;
export type SeasonInput = z.infer<typeof seasonSchema>;
export type CropInput = z.infer<typeof cropSchema>;
export type CropRuleInput = z.infer<typeof cropRuleSchema>;
export type AdvisoryInput = z.infer<typeof advisorySchema>;
export type GenerateRecommendationInput = z.infer<typeof generateRecommendationSchema>;
