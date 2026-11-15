// Domain Types for KaBuyo Automotive Marketplace

export interface User {
  id: number;
  fullName?: string;
  full_name?: string;
  email: string;
  phone?: string | null;
  role: 'buyer' | 'admin';
  createdAt?: string;
  created_at?: string;
}

export type TransmissionType = 'automatic' | 'manual';
export type FuelType = 'gasoline' | 'diesel' | 'hybrid' | 'electric';
export type BodyType = 'sedan' | 'suv' | 'hatchback' | 'pickup' | 'mpv' | 'van' | 'coupe' | 'wagon';
export type CarCondition = 'used' | 'certified';
export type AssuranceType = '160-point' | 'clean-title' | 'none';
export type CarStatus = 'available' | 'reserved' | 'sold' | 'hidden';

export interface Car {
  id: number;
  stockNo?: string;
  stock_no?: string;
  brand: string;
  model: string;
  variant?: string | null;
  title?: string;
  year?: number;
  model_year?: number;
  price: number | string;
  priceLabel?: string;
  monthlyEstimate?: string;
  mileageKm?: number;
  mileage_km?: number;
  mileageLabel?: string;
  transmission: TransmissionType;
  transmissionLabel?: string;
  fuel: FuelType;
  fuelLabel?: string;
  bodyType?: BodyType;
  body_type?: BodyType;
  bodyLabel?: string;
  conditionType?: CarCondition;
  condition_type?: CarCondition;
  color?: string | null;
  cityHub?: string | null;
  city_hub?: string | null;
  assurance: AssuranceType;
  assuranceLabel?: string;
  status: CarStatus;
  badgeText?: string | null;
  badge_text?: string | null;
  description?: string | null;
  created_at?: string;
  images?: { url: string; isPrimary?: boolean; is_primary?: boolean }[];
  primaryImage?: string | null;
  primary_image?: string | null;
  image_count?: number;
  avg_rating?: number | null;
  review_count?: number;
  reviews?: {
    count: number;
    averageRating: number;
  };
  hold?: {
    expiresAt: string;
    hoursLeft: number;
  } | null;
}

export interface CarFacets {
  total: number;
  available: number;
  brands: { value: string; label: string; count: number }[];
  bodyTypes: { value: string; label: string; count: number }[];
  fuels: { value: string; label: string; count: number }[];
  transmissions: { value: string; label: string; count: number }[];
  assurances: { value: string; label: string; count: number }[];
  priceBands: { value: string; label: string; count: number }[];
  years: { min: number | null; max: number | null };
}

export interface CarFilterParams {
  brand?: string;
  body?: string;
  fuel?: string;
  transmission?: string;
  assurance?: string;
  minPrice?: number | string;
  maxPrice?: number | string;
  yearFrom?: number | string;
  yearTo?: number | string;
  q?: string;
  sort?: 'price_asc' | 'price_desc' | 'year_desc' | 'mileage_asc' | 'newest';
  page?: number;
  limit?: number;
}

export interface CarReview {
  id: number;
  car_id: number;
  user_id: number;
  user_name?: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected' | 'published';
  created_at: string;
}

export interface Reservation {
  id: number;
  ref_no: string;
  car_id: number;
  user_id?: number | null;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  contact_method: 'phone' | 'whatsapp' | 'email';
  notes?: string | null;
  deposit_amount: number | string;
  status: 'active' | 'completed' | 'cancelled' | 'expired';
  created_at: string;
  expires_at: string;
  brand?: string;
  model?: string;
  variant?: string;
  model_year?: number;
  year?: number;
  price?: number | string;
  stock_no?: string;
  stockNo?: string;
  primary_image?: string;
  primaryImage?: string;
}

export interface ReservationReceipt {
  reservation: Reservation;
  car: Car;
  business: {
    holdHours: number;
    depositPercent: number;
    depositAmount: number;
    expiresAt: string;
  };
}

export interface SellSubmission {
  id: number;
  ref_no: string;
  user_id?: number | null;
  brand: string;
  model: string;
  model_year: number;
  mileage_km?: number | null;
  transmission?: string | null;
  fuel?: string | null;
  condition_text?: string | null;
  accident_history?: string | null;
  owners?: string | null;
  service_records?: string | null;
  known_issues?: string | null;
  asking_price: number | string;
  commission_rate: number | string;
  commission_amount: number | string;
  net_payout: number | string;
  seller_name: string;
  seller_contact: string;
  seller_email: string;
  status: 'pending' | 'inspection' | 'verified' | 'rejected' | 'listed';
  admin_notes?: string | null;
  created_at: string;
  photos?: { id: number; file_path: string; shot_type?: string }[];
}

export interface Inquiry {
  id: number;
  ref_no: string;
  car_id?: number | null;
  name: string;
  email: string;
  phone?: string | null;
  subject?: string | null;
  message: string;
  type: 'general' | 'price_negotiation' | 'test_drive';
  status: 'new' | 'replied' | 'closed';
  created_at: string;
  car_label?: string;
}

export interface TestDrive {
  id: number;
  ref_no: string;
  car_id?: number | null;
  user_id?: number | null;
  name: string;
  email: string;
  phone: string;
  preferred_date?: string | null;
  preferred_time?: string | null;
  location?: string | null;
  notes?: string | null;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  created_at: string;
  brand?: string;
  model?: string;
  model_year?: number;
}

export interface AdminKpis {
  listed: number;
  available: number;
  reserved: number;
  sold: number;
  availableValue?: number;
  availableValueLabel?: string;
  activeHolds: number;
  depositsHeld: number;
  depositsHeldLabel?: string;
  completedSales: number;
  revenue: number;
  revenueLabel?: string;
  newInquiries: number;
  newTestDrives: number;
  pendingConsignments: number;
  pendingReviews: number;
  // Legacy aliases
  inventory_total?: number;
  inventory_available?: number;
  active_holds?: number;
  sales_mtd?: number;
  revenue_mtd?: number;
  pending_consignments?: number;
  new_inquiries?: number;
}

export interface AdminCharts {
  sales?: Array<{ month: string; deals: number; revenue: number; revenueLabel?: string }>;
  brands?: Array<{ brand: string; listings: number; available: number; avgPrice: number; avgPriceLabel?: string }>;
  inventory?: Array<{ status: string; listings: number; stock_value: number; avg_price: number }>;
  bands?: Array<{ band: string; count: number }>;
  funnel?: {
    steps: Array<{ key: string; label: string; value: number }>;
    sellThroughRate?: number;
  };
}

export interface AdminSummary {
  kpis: AdminKpis;
  charts?: AdminCharts;
  recent_reservations?: Reservation[];
  pending_consignments?: SellSubmission[];
}

export interface AdminCarParams {
  brand?: string;
  status?: string;
  q?: string;
  page?: number;
  limit?: number;
}
