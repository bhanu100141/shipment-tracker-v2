import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Generate plan number in format: PLAN-YYYYMMDD-XXX
export function generatePlanNumber(): string {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0')
  return `PLAN-${year}${month}${day}-${random}`
}

// Generate QR code data string
export function generateQRData(
  planNumber: string,
  shopName: string,
  itemNumber: string,
  cartonNumber: number,
  totalCartons: number
): string {
  return `${planNumber}|${shopName}|${itemNumber}|${cartonNumber}-OF-${totalCartons}`
}

// Parse QR code data string
export function parseQRData(qrData: string): {
  planNumber: string
  shopName: string
  itemNumber: string
  cartonNumber: number
  totalCartons: number
} | null {
  const parts = qrData.split('|')
  if (parts.length !== 4) return null

  const [planNumber, shopName, itemNumber, cartonInfo] = parts
  const cartonParts = cartonInfo.split('-OF-')
  if (cartonParts.length !== 2) return null

  return {
    planNumber,
    shopName,
    itemNumber,
    cartonNumber: parseInt(cartonParts[0], 10),
    totalCartons: parseInt(cartonParts[1], 10)
  }
}

// Calculate totals for an item
export function calculateItemTotals(item: {
  totalCartons: number
  qtyPerCarton: number
  pricePerUnit: number
  cbmPerCarton: number
  kgPerCarton: number
  unit?: string
  discount?: number
  freightAndPackaging?: number
  deposit?: number
}) {
  const totalQty = item.totalCartons * item.qtyPerCarton
  const billAmount = totalQty * item.pricePerUnit
  const discount = item.discount || 0
  const freightAndPackaging = item.freightAndPackaging || 0
  const totalAmount = billAmount - discount + freightAndPackaging
  const deposit = item.deposit || 0
  const balanceAmount = totalAmount - deposit
  
  // Excel-like calculation for CBM and Weight
  // =IF(EXACT("SAME",UPPER(TRIM(unit))),1*cbmPerCarton,cbmPerCarton*totalCartons)
  const isSameUnit = item.unit?.toUpperCase().trim() === 'SAME'
  const totalCBM = isSameUnit ? item.cbmPerCarton : item.cbmPerCarton * item.totalCartons
  const totalWeight = isSameUnit ? item.kgPerCarton : item.kgPerCarton * item.totalCartons

  return {
    totalQty,
    billAmount,
    totalAmount,
    balanceAmount,
    totalCBM,
    totalWeight
  }
}

// Format currency
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount)
}

// Format date
export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

// Status colors
export function getStatusColor(status: string): string {
  switch (status) {
    case 'DRAFT':
      return 'bg-gray-100 text-gray-800'
    case 'LOADING':
      return 'bg-yellow-100 text-yellow-800'
    case 'LOCKED':
      return 'bg-blue-100 text-blue-800'
    case 'IN_TRANSIT':
      return 'bg-purple-100 text-purple-800'
    case 'DELIVERED':
      return 'bg-green-100 text-green-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

// QR Code status colors
export function getQRStatusColor(status: string): string {
  switch (status) {
    case 'PENDING':
      return 'bg-gray-100 text-gray-800'
    case 'LOADED':
      return 'bg-blue-100 text-blue-800'
    case 'RECEIVED':
      return 'bg-green-100 text-green-800'
    case 'DELIVERED':
      return 'bg-emerald-100 text-emerald-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}
