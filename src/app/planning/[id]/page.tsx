'use client'

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { formatDate, formatCurrency, getStatusColor } from '@/lib/utils'

interface Item {
  id: string
  itemNumber: string
  itemDetail: string
  correctItemDetail: string | null
  estimatedTotalCartons: number
  qtyPerCarton: number
  estimatedTotalQty: number
  unit: string
  pricePerUnit: number
  estimatedBillAmount: number
  discount: number
  freightAndPackaging: number
  estimatedTotalAmount: number
  deposit: number
  estimatedBalanceAmount: number
  cbmPerCarton: number
  estimatedTotalCBM: number
  kgPerCarton: number
  estimatedTotalWeight: number
  containerNumber: string
  containerPosition: string | null
  actualTotalCartons: number | null
  actualTotalQty: number | null
  actualBillAmount: number | null
  actualTotalAmount: number | null
  actualBalanceAmount: number | null
  actualTotalCBM: number | null
  actualTotalWeight: number | null
  loadedAt: string | null
  receivedAt: string | null
  qrCodes: Array<{ id: string; status: string }>
}

interface Shop {
  id: string
  shopName: string
  items: Item[]
}

interface PlanningSheet {
  id: string
  planNumber: string
  status: string
  createdAt: string
  updatedAt: string
  totalCBM: number
  totalWeight: number
  totalAmount: number
  totalCartons: number
  shops: Shop[]
}

export default function PlanningSheetDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [sheet, setSheet] = useState<PlanningSheet | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchSheet()
  }, [id])

  const fetchSheet = async () => {
    try {
      const response = await fetch(`/api/planning/${id}`)
      const data = await response.json()
      if (data.success) {
        setSheet(data.data)
      } else {
        setError(data.error)
      }
    } catch {
      setError('Failed to fetch planning sheet')
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (newStatus: string) => {
    try {
      const response = await fetch(`/api/planning/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })
      const data = await response.json()
      if (data.success) {
        setSheet(data.data)
      } else {
        alert(data.error)
      }
    } catch {
      alert('Failed to update status')
    }
  }

  const downloadExcel = () => {
    window.open(`/api/planning/${id}/export`, '_blank')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  if (error || !sheet) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-red-50 text-red-600 p-4 rounded-lg">
          {error || 'Planning sheet not found'}
        </div>
        <Link href="/" className="btn btn-secondary mt-4">
          Back to Dashboard
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold text-gray-900">{sheet.planNumber}</h1>
            <span className={`status-badge ${getStatusColor(sheet.status)}`}>
              {sheet.status.replace('_', ' ')}
            </span>
          </div>
          <p className="text-gray-600">
            Created {formatDate(sheet.createdAt)} • Updated {formatDate(sheet.updatedAt)}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link href={`/planning/${id}/qr`} className="btn btn-secondary">
            View QR Codes
          </Link>
          <button onClick={downloadExcel} className="btn btn-secondary">
            Export Excel
          </button>
          {sheet.status === 'DRAFT' && (
            <button onClick={() => updateStatus('LOADING')} className="btn btn-primary">
              Start Loading
            </button>
          )}
          {sheet.status === 'LOADING' && (
            <button onClick={() => updateStatus('LOCKED')} className="btn btn-success">
              Lock & Finalize
            </button>
          )}
          {sheet.status === 'LOCKED' && (
            <button onClick={() => updateStatus('IN_TRANSIT')} className="btn btn-primary">
              Mark In Transit
            </button>
          )}
          {sheet.status === 'IN_TRANSIT' && (
            <button onClick={() => updateStatus('DELIVERED')} className="btn btn-success">
              Mark Delivered
            </button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="card text-center">
          <div className="text-2xl font-bold text-blue-600">{sheet.totalCartons}</div>
          <div className="text-sm text-gray-500">Total Cartons</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-green-600">{sheet.totalCBM.toFixed(2)}</div>
          <div className="text-sm text-gray-500">Total CBM</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-orange-600">{sheet.totalWeight.toFixed(1)} KG</div>
          <div className="text-sm text-gray-500">Total Weight</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-purple-600">{formatCurrency(sheet.totalAmount)}</div>
          <div className="text-sm text-gray-500">Total Amount</div>
        </div>
      </div>

      {/* Shops & Items Table */}
      <div className="card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Shop</th>
              <th>Item Number</th>
              <th>Item Detail</th>
              <th>Cartons</th>
              <th>Qty/Carton</th>
              <th>Total Qty</th>
              <th>Unit</th>
              <th>Price</th>
              <th>Bill Amount</th>
              <th>Total Amount</th>
              <th>CBM</th>
              <th>Weight (KG)</th>
              <th>Container</th>
              <th>Position</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {sheet.shops.map(shop => (
              shop.items.map((item, itemIndex) => {
                const hasActual = item.actualTotalCartons !== null
                const cartons = hasActual ? item.actualTotalCartons : item.estimatedTotalCartons
                const totalQty = hasActual ? item.actualTotalQty : item.estimatedTotalQty
                const billAmount = hasActual ? item.actualBillAmount : item.estimatedBillAmount
                const totalAmount = hasActual ? item.actualTotalAmount : item.estimatedTotalAmount
                const totalCBM = hasActual ? item.actualTotalCBM : item.estimatedTotalCBM
                const totalWeight = hasActual ? item.actualTotalWeight : item.estimatedTotalWeight

                const loadedCount = item.qrCodes.filter(qr => qr.status !== 'PENDING').length
                const totalQRs = item.qrCodes.length

                return (
                  <tr key={item.id} className={hasActual && item.actualTotalCartons !== item.estimatedTotalCartons ? 'bg-yellow-50' : ''}>
                    {itemIndex === 0 && (
                      <td rowSpan={shop.items.length} className="font-medium bg-gray-50 align-top">
                        {shop.shopName}
                      </td>
                    )}
                    <td>{item.itemNumber}</td>
                    <td className="max-w-xs truncate" title={item.itemDetail}>
                      {item.itemDetail}
                    </td>
                    <td>
                      {cartons}
                      {hasActual && item.actualTotalCartons !== item.estimatedTotalCartons && (
                        <span className="text-xs text-gray-500 block">
                          (was {item.estimatedTotalCartons})
                        </span>
                      )}
                    </td>
                    <td>{item.qtyPerCarton}</td>
                    <td>{totalQty}</td>
                    <td>{item.unit}</td>
                    <td>{item.pricePerUnit}</td>
                    <td>{formatCurrency(billAmount || 0)}</td>
                    <td>{formatCurrency(totalAmount || 0)}</td>
                    <td>{(totalCBM || 0).toFixed(3)}</td>
                    <td>{(totalWeight || 0).toFixed(1)}</td>
                    <td>{item.containerNumber}</td>
                    <td>{item.containerPosition || '-'}</td>
                    <td>
                      <span className={`text-xs ${loadedCount === totalQRs ? 'text-green-600' : 'text-gray-500'}`}>
                        {loadedCount}/{totalQRs} scanned
                      </span>
                    </td>
                  </tr>
                )
              })
            ))}
          </tbody>
        </table>
      </div>

      {/* Back Button */}
      <div className="mt-6">
        <Link href="/" className="btn btn-secondary">
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
