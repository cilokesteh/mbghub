export type NotificationType =
  | "order"
  | "delivery"
  | "review"
  | "system"
  | "alert"

export type SchoolAccreditation =
  | "A"
  | "B"
  | "C"
  | "Terakreditasi"
  | "Tidak Terakreditasi"

export type SchoolEducationType =
  | "SD"
  | "SMP"
  | "SMA"
  | "SMK"
  | "MI"
  | "MTs"
  | "MA"

export type UserRole =
  | "admin"
  | "organization"
  | "branch"
  | "supplier"
  | "school"
  | "central_supervisor"
  | "regional_supervisor"

export type UserSubRole =
  | "owner"
  | "manager"
  | "staff"
  | "driver"
  | "field_assistant"
  | "preparation_coordinator"
  | "preparation"
  | "processing_coordinator"
  | "processing"
  | "packing_coordinator"
  | "packing"
  | "distribution_coordinator"
  | "distribution"
  | "washing_coordinator"
  | "washing"
  | "cleaning_service"
  | "security"

export type OrderStatus =
  | "pending"
  | "accepted"
  | "preparing"
  | "dispatched"
  | "delivered"
  | "received"
  | "partially_received"
  | "completed"
  | "cancelled"
  | "rejected"

export type PurchaseOrderStatus =
  | "draft"
  | "open"
  | "matched"
  | "ordered"
  | "partially_ordered"
  | "rejected"
  | "cancelled"

export type BranchDeliveryStatus =
  | "waiting"
  | "departed"
  | "on_route"
  | "arrived"
  | "confirmed"

export type MenuStatus =
  | "draft"
  | "open"
  | "preparing"
  | "cooking"
  | "packing"
  | "delivering"
  | "received"
  | "completed"

export type Priority =
  | "low"
  | "normal"
  | "high"
  | "urgent"

export type StockOpnameStatus =
  | "draft"
  | "completed"
  | "cancelled"

export type AttendanceStatus =
  | "present"
  | "late"
  | "absent"
  | "leave"
  | "sick"

export type AssetTransactionType =
  | "lost"
  | "disposed"
  | "maintenance"
  | "retired"
  | "returned_to_active"

export interface EmployeeProfile {
  id: string
  profile_id: string
  daily_salary: number
  account_no: string | null
  created_at: string
  updated_at: string
  profile?: Profile
}

export interface Attendance {
  id: string
  profile_id: string
  branch_id: string | null
  date: string
  check_in_time: string
  check_in_location: unknown // PostGIS geography type
  check_in_photo: string | null
  check_out_time: string | null
  check_out_location: unknown | null // PostGIS geography type
  check_out_photo: string | null
  work_hours: number | null
  status: AttendanceStatus
  created_at: string
  updated_at: string
  profile?: Profile
  branch?: Branch
}

export interface Profile {
  id: string
  email: string
  full_name: string | null
  role: UserRole
  phone: string | null
  avatar_url: string | null
  is_active: boolean
  is_linked: boolean
  trial_ends_at?: string | null
  plan?: string | null
  created_at: string
  updated_at: string
  employee_profile?: EmployeeProfile
}

export interface Organization {
  id: string
  subdistrict_id: string
  district_id: string
  city_id: string
  province_id: string
  name: string
  contact_name: string | null
  contact_phone: string | null
  email: string | null
  address: string | null
  subdistrict: string | null
  district: string | null
  city: string | null
  province: string | null
  country: string
  coords: unknown // PostGIS geography type
  timezone: string
  is_active: boolean
  rating: number
  reliability_score: number
  total_orders: number
  on_time_rate: number
  spoilage_rate: number
  notes: string | null
  created_at: string
  updated_at: string
  branches?: Branch[]
  users?: OrganizationUser[]
}

export interface OrganizationUser {
  id: string
  organization_id: string
  user_id: string
  role: UserSubRole
  is_active: boolean
  created_at: string
}

export interface Branch {
  id: string
  organization_id: string
  subdistrict_id: string
  district_id: string
  city_id: string
  province_id: string
  name: string
  address: string | null
  subdistrict: string | null
  district: string | null
  city: string | null
  province: string | null
  country: string
  phone: string | null
  email: string | null
  coords: unknown // PostGIS geography type
  timezone: string
  is_active: boolean
  created_at: string
  updated_at: string
  schools?: School[]
  users?: BranchUser[]
}

export interface BranchUser {
  id: string
  branch_id: string
  user_id: string
  role: UserSubRole
  is_active: boolean
  created_at: string
}

export interface Supplier {
  id: string
  subdistrict_id: string
  district_id: string
  city_id: string
  province_id: string
  name: string
  contact_name: string | null
  contact_phone: string | null
  email: string | null
  address: string | null
  subdistrict: string | null
  district: string | null
  city: string | null
  province: string | null
  country: string
  coords: unknown
  delivery_radius_meters: number
  is_active: boolean
  rating: number
  reliability_score: number
  total_orders: number
  on_time_rate: number
  spoilage_rate: number
  notes: string | null
  created_at: string
  updated_at: string
  users?: SupplierUser[]
}

export interface SupplierUser {
  id: string
  supplier_id: string
  user_id: string
  role: UserSubRole
  is_active: boolean
  created_at: string
}

export interface School {
  id: string
  branch_id: string
  subdistrict_id: string
  district_id: string
  city_id: string
  province_id: string
  code: string | null
  name: string
  npsn: string | null
  accreditation: SchoolAccreditation | null
  education_type: SchoolEducationType | null
  contact_name: string | null
  contact_phone: string | null
  email: string | null
  post_code: string | null
  address: string | null
  subdistrict: string | null
  district: string | null
  city: string | null
  province: string | null
  country: string
  coords: unknown // PostGIS geography type
  total_students: number
  total_female_students: number
  total_male_students: number
  status: string
  is_active: boolean
  created_at: string
  updated_at: string
  users?: SchoolUser[]
}

export interface SchoolUser {
  id: string
  school_id: string
  user_id: string
  role: UserSubRole
  is_active: boolean
  created_at: string
}

export interface Product {
  id: string
  sku: string | null
  name: string
  description: string | null
  category: string | null
  perishability_score: number | null
  unit: string
  image_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface SupplierProduct {
  id: string
  supplier_id: string
  product_id: string
  price: number
  min_order_qty: number
  max_daily_capacity: number | null
  lead_time_hours: number
  available: boolean
  notes: string | null
  created_at: string
  updated_at: string
  product?: Product
  supplier?: Supplier
}

export interface PurchaseOrder {
  id: string
  purchase_order_number: string | null
  branch_id: string
  created_by: string
  status: PurchaseOrderStatus
  priority: Priority
  purchased_at: string
  needed_by: string | null
  notes: string | null
  total_estimated_amount: number
  created_at: string
  updated_at: string
  branch?: Branch
  creator?: Profile
  items?: PurchaseItem[]
}

export interface PurchaseItem {
  id: string
  purchase_order_id: string
  product_id: string
  qty: number
  unit: string | null
  supplier_product_id: string | null
  estimated_price: number | null
  notes: string | null
  created_at: string
  product?: Product
}

export interface Order {
  id: string
  order_number: string | null
  purchase_order_id: string | null
  supplier_id: string
  branch_id: string
  status: OrderStatus
  total_amount: number
  accepted_at: string | null
  dispatched_at: string | null
  delivered_at: string | null
  received_at: string | null
  expected_delivery: string | null
  tracking_info: Record<string, unknown>
  notes: string | null
  created_at: string
  updated_at: string
  supplier?: Supplier
  branch?: Branch
  items?: OrderItem[]
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  supplier_product_id: string | null
  qty: number
  unit: string | null
  unit_price: number
  total_price: number
  created_at: string
  product?: Product
}

export interface Delivery {
  id: string
  order_id: string
  driver_name: string | null
  driver_phone: string | null
  vehicle_plate: string | null
  eta: string | null
  actual_arrival: string | null
  temperature_at_arrival: number | null
  condition_notes: string | null
  quality_passed: boolean | null
  received_by: string | null
  photos: string[]
  created_at: string
  updated_at: string
}

export interface Review {
  id: string
  order_id: string
  supplier_id: string
  branch_id: string
  reviewer_id: string
  rating: number
  comment: string | null
  spoilage_report: boolean
  on_time: boolean
  created_at: string
}

export interface SupplierPerformance {
  id: string
  supplier_id: string
  date: string
  on_time_deliveries: number | null
  late_deliveries: number | null
  spoilage_incidents: number | null
  total_orders: number | null
  total_revenue: number | null
  avg_lead_time_hours: number | null
  avg_rating: number | null
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string | null
  type: NotificationType
  related_entity_type: string | null
  related_entity_id: string | null
  is_read: boolean
  created_at: string
}

export interface SupplierRecommendation {
  supplier_id: string
  supplier_name: string
  distance_meters: number
  within_radius: boolean
  avg_price: number
  lead_time_hours: number
  rating: number
  reliability_score: number
  on_time_rate: number
  spoilage_rate: number
  products_available: number
  total_products_requested: number
  can_meet_deadline: boolean
  recommendation_score: number
}

export interface Province {
  id: string
  code: string | null
  name: string
  created_at: string
  updated_at: string
}

export interface City {
  id: string
  province_id: string
  code: string | null
  name: string
  created_at: string
  updated_at: string
}

export interface District {
  id: string
  city_id: string
  code: string | null
  name: string
  created_at: string
  updated_at: string
}

export interface SubDistrict {
  id: string
  district_id: string
  code: string | null
  name: string
  created_at: string
  updated_at: string
}

export interface Inventory {
  id: string
  branch_id: string
  product_id: string
  qty: number
  last_updated: string
  product?: Product
  branch?: Branch
}

export interface StockOpname {
  id: string
  branch_id: string
  status: StockOpnameStatus
  notes: string | null
  created_by: string | null
  created_at: string
  completed_at: string | null
  completed_by: string | null
  branch?: Branch
  creator?: Profile
  completer?: Profile
  items?: StockOpnameItem[]
}

export interface StockOpnameItem {
  id: string
  stock_opname_id: string
  product_id: string
  system_qty: number
  physical_qty: number
  variance_qty: number
  reason: string | null
  unit_price: number
  variance_value: number
  created_at: string
  product?: Product
}

export interface Vehicle {
  id: string
  branch_id: string
  plate_number: string
  last_km: number
  service_km: number
  last_service_km: number
  tax_price: number
  tax_payed_at: string | null
  last_tax_payed_at: string | null
  created_at: string
  branch?: Branch
}

export interface Recipe {
  id: string
  branch_id: string
  name: string
  description: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  branch?: Branch
  creator?: Profile
  items?: RecipeItem[]
}

export interface RecipeItem {
  id: string
  recipe_id: string
  product_id: string
  gross_qty: number
  net_qty: number
  created_at: string
  recipe?: Recipe
  product?: Product
}

export interface Menu {
  id: string
  branch_id: string
  menu_date: string
  total_pax: number
  status: MenuStatus
  created_by: string | null
  created_at: string
  updated_at: string
  branch?: Branch
  creator?: Profile
  items?: MenuItem[]
}

export interface MenuItem {
  id: string
  menu_id: string
  recipe_id: string | null
  product_id: string | null
  planned_quantity: number
  created_at: string
  menu?: Menu
  recipe?: Recipe
  product?: Product
}

export interface BranchDelivery {
  id: string
  menu_id: string
  school_id: string
  driver_id: string | null
  vehicle_id: string | null
  pax: number
  status: BranchDeliveryStatus
  coords: unknown // PostGIS
  departure_time: string | null
  arrival_time: string | null
  created_at: string
  menu?: Menu
  school?: School
  driver?: Profile
  vehicle?: Vehicle
}

export interface DeliveryLocationLog {
  id: string
  branch_delivery_id: string
  coords: unknown // PostGIS
  covered_km: number
  recorded_at: string
  branch_delivery?: BranchDelivery
}

export interface DeliveryConfirmation {
  id: string
  branch_delivery_id: string
  received_pax: number
  food_condition_rating: number | null
  food_variety_rating: number | null
  taste_rating: number | null
  notes: string | null
  confirmed_by: string | null
  confirmed_at: string
  branch_delivery?: BranchDelivery
  confirmer?: Profile
}

export interface SpoiledMenuItem {
  id: string
  confirmation_id: string
  menu_item_id: string
  note: string | null
  confirmation?: DeliveryConfirmation
  menu_item?: MenuItem
}

export interface Asset {
  id: string
  branch_id: string
  name: string
  description: string | null
  asset_number: string
  created_by: string | null
  order_item_id: string | null
  location: string | null
  purchase_date: string
  purchase_price: number
  useful_life_years: number
  salvage_value: number
  quantity: number
  quantity_maintenance: number
  quantity_lost: number
  quantity_disposed: number
  quantity_retired: number
  created_at: string
  updated_at: string
  branch?: Branch
  creator?: Profile
  order_item?: OrderItem
  transactions?: AssetTransaction[]
}

export interface AssetTransaction {
  id: string
  asset_id: string
  transaction_type: AssetTransactionType
  quantity: number
  notes: string | null
  reported_by: string | null
  created_at: string
  asset?: Asset
  reporter?: Profile
}

export interface Student {
  id: string
  school_id: string
  nisn: string | null
  name: string
  class: string | null
  gender: string | null
  food_allergies: string | null
  information: string | null
  created_at: string
  updated_at: string
  school?: School
  health_checks?: StudentHealthCheck[]
}

export interface StudentHealthCheck {
  id: string
  student_id: string
  check_date: string
  height_cm: number | null
  weight_kg: number | null
  snellen_chart_m: string | null
  blood_pressure: string | null
  smoking: boolean | null
  blood_sugar: number | null
  tuberculosis: boolean | null
  hepatitis: boolean | null
  created_by: string | null
  created_at: string
  updated_at: string
  student?: Student
  creator?: Profile
}
