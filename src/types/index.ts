// Type definitions for the Cargo Planning & Tracking System

export type PlanningSheetStatus = 'DRAFT' | 'LOADING' | 'LOCKED' | 'IN_TRANSIT' | 'DELIVERED'
export type QRCodeStatus = 'PENDING' | 'LOADED' | 'RECEIVED' | 'DELIVERED'
export type ContainerPosition = 'Left' | 'Right' | 'Top' | 'Bottom' | 'Center'
export type Unit = 'DOZ' | 'BOX' | 'PCS'

// Form types for creating/editing items
export interface ItemFormData {
  itemNumber: string
  itemDetail: string
  correctItemDetail?: string
  totalCartons: number
  qtyPerCarton: number
  unit: Unit
  pricePerUnit: number
  discount: number
  freightAndPackaging: number
  deposit: number
  cbmPerCarton: number
  kgPerCarton: number
  containerNumber: string
  containerPosition?: ContainerPosition
}

// Form types for creating shops
export interface ShopFormData {
  shopName: string
  items: ItemFormData[]
}

// Form types for creating planning sheets
export interface PlanningSheetFormData {
  shops: ShopFormData[]
}

// API Response types
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// Full item with calculated fields
export interface ItemWithCalculations extends ItemFormData {
  id: string
  shopId: string
  totalQty: number
  billAmount: number
  totalAmount: number
  balanceAmount: number
  totalCBM: number
  totalWeight: number
  // Actual values
  actualTotalCartons?: number
  actualTotalQty?: number
  actualBillAmount?: number
  actualTotalAmount?: number
  actualBalanceAmount?: number
  actualTotalCBM?: number
  actualTotalWeight?: number
  // Status
  loadedAt?: Date
  receivedAt?: Date
}

// Full shop with items
export interface ShopWithItems {
  id: string
  shopName: string
  planningSheetId: string
  items: ItemWithCalculations[]
}

// Full planning sheet
export interface PlanningSheetWithShops {
  id: string
  planNumber: string
  status: PlanningSheetStatus
  createdAt: Date
  updatedAt: Date
  totalCBM: number
  totalWeight: number
  totalAmount: number
  totalCartons: number
  shops: ShopWithItems[]
}

// QR Code full data
export interface QRCodeData {
  id: string
  itemId: string
  qrData: string
  cartonNumber: number
  totalCartons: number
  scannedAtSource?: Date
  scannedAtDestination?: Date
  scannedBy?: string
  status: QRCodeStatus
  // Related item info for display
  item?: {
    itemNumber: string
    itemDetail: string
    containerNumber: string
    containerPosition?: string
    shop: {
      shopName: string
      planningSheet: {
        planNumber: string
      }
    }
  }
}

// Scan result
export interface ScanResult {
  success: boolean
  qrCode?: QRCodeData
  error?: string
}

// Update actual quantities request
export interface UpdateActualRequest {
  itemId: string
  actualTotalCartons: number
  containerPosition?: ContainerPosition
}

// Excel export row format (matching your screenshots)
export interface ExcelRow {
  'Shop Number': string
  'Item Number': string
  'Item Detail': string
  'Correct Item Detail': string
  'Total Carton': number
  'Qty Per Carton': number
  'Total Qty.': number
  'Unit': string
  'Price': number
  'Bill Amount': number
  'Discount': number
  'Freight and Wooden Packaging': number
  'Total Amount': number
  'Deposit': number
  'Balance Amount': number
  'CBM per Carton': number
  'Total CBM': number
  'KG per Carton': number
  'Total Weight in KG': number
  'CONTAINER NO.': string
  'Position': string
}
