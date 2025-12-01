'use client'

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { formatDate, formatCurrency, getStatusColor } from '@/lib/utils'

type UserRole = 'admin' | 'loader' | 'unloader' | null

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
  const [userRole, setUserRole] = useState<UserRole>(null)

  useEffect(() => {
    fetchSheet()
  }, [id])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('user')
      if (user) {
        try {
          const userData = JSON.parse(user)
          setUserRole(userData.role as UserRole)
        } catch (e) {
          console.error('Error parsing user data:', e)
        }
      }
    }
  }, [])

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

  const handleRowClick = (item: Item, shop: Shop) => {
    console.log('Row clicked!') // Debug log
    console.log('Sheet status:', sheet?.status) // Debug log
    
    // Only allow editing if status is 'draft' or 'loading' (case-insensitive)
    const normalizedStatus = sheet?.status?.toLowerCase();
    if (sheet && (normalizedStatus === 'draft' || normalizedStatus === 'loading')) {
      console.log('Status allows editing') // Debug log
      const itemData = {
        ...item,
        shopName: shop.shopName,
        shopId: shop.id,
        planId: sheet.id // Include planId to maintain reference to the original plan
      }
      console.log('Item data being passed:', itemData)
      const queryString = JSON.stringify(itemData)
      console.log('Query string:', queryString)
      window.location.href = `/planning/new?item=${encodeURIComponent(queryString)}`
    } else {
      console.log('Status does not allow editing') // Debug log
    }
  }

  const handleShowAllRows = () => {
    if (!sheet) return;
    
    // Create an array to hold all items with their shop information
    const allItems = sheet.shops.flatMap(shop => 
      shop.items.map(item => ({
        ...item,
        shopName: shop.shopName,
        shopId: shop.id,
        planId: sheet.id
      }))
    );
    
    if (allItems.length > 0) {
      const queryString = JSON.stringify(allItems);
      window.location.href = `/planning/new?items=${encodeURIComponent(queryString)}`;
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
            <button onClick={handleShowAllRows} className="btn btn-primary">
              Edit All Items
            </button>
          )}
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
      <div className="card overflow-hidden shadow-sm rounded-lg border border-gray-200">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Shop
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Item Number
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Item Detail
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cartons
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Qty/Carton
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Qty
                </th>
                <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Unit
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Price
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Bill Amount
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Amount
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  CBM
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Weight (KG)
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Container
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Position
                </th>
                <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sheet.shops.flatMap(shop =>
                shop.items.map((item, itemIndex) => {
                  const hasActual = item.actualTotalCartons !== null;
                  const isAdmin = userRole === 'admin';
                  const cartons = hasActual ? item.actualTotalCartons : item.estimatedTotalCartons;
                  const totalQty = hasActual ? item.actualTotalQty : item.estimatedTotalQty;
                  const billAmount = hasActual ? item.actualBillAmount : item.estimatedBillAmount;
                  const totalAmount = hasActual ? item.actualTotalAmount : item.estimatedTotalAmount;
                  const totalCBM = hasActual ? item.actualTotalCBM : item.estimatedTotalCBM;
                  const totalWeight = hasActual ? item.actualTotalWeight : item.estimatedTotalWeight;
                  const loadedCount = item.qrCodes.filter(qr => qr.status !== 'PENDING').length;
                  const totalQRs = item.qrCodes.length;
                  const isMismatch = hasActual && item.actualTotalCartons !== item.estimatedTotalCartons;

                  return (
                    <tr 
                      key={`${shop.id}-${item.id}`}
                      className={`
                        transition-colors duration-150
                        ${isMismatch ? 'bg-yellow-50' : 'hover:bg-gray-50'}
                      `}
                      onClick={(e) => {
                        // Don't trigger if clicking on a button, link, or input
                        const target = e.target as HTMLElement;
                        if (target.tagName === 'BUTTON' || 
                            target.tagName === 'A' || 
                            target.tagName === 'INPUT' ||
                            target.closest('button, a, input, .no-row-click')) {
                          return;
                        }
                        
                        if (sheet && (sheet.status?.toLowerCase() === 'draft' || sheet.status?.toLowerCase() === 'loading')) {
                          console.log('Row click triggered');
                          handleRowClick(item, shop);
                        }
                      }}
                      title={sheet && !['draft', 'loading'].includes(sheet.status?.toLowerCase()) 
                        ? 'This plan is locked and cannot be edited' 
                        : 'Click to edit this item'}
                    >
                      {itemIndex === 0 && (
                        <td 
                          rowSpan={shop.items.length} 
                          className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 bg-gray-50 align-top"
                        >
                          <div 
                            className={`inline-block ${(sheet && (sheet.status?.toLowerCase() === 'draft' || sheet.status?.toLowerCase() === 'loading')) 
                              ? 'cursor-pointer hover:underline' 
                              : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (sheet && (sheet.status?.toLowerCase() === 'draft' || sheet.status?.toLowerCase() === 'loading')) {
                                handleShowAllRows();
                              }
                            }}
                            title="Click to edit all items for this shop"
                          >
                            {shop.shopName}
                          </div>
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {item.itemNumber}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate" title={item.itemDetail}>
                        {item.itemDetail}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {hasActual ? (
                          isAdmin ? (
                            <div className="flex flex-col items-end">
                              <span className={isMismatch ? 'text-yellow-700 font-semibold' : ''}>
                                {item.actualTotalCartons}
                              </span>
                              <span className="text-xs text-gray-500">
                                Prev: {item.estimatedTotalCartons}
                              </span>
                            </div>
                          ) : (
                            <span className={`inline-flex items-center ${isMismatch ? 'text-yellow-700 font-medium' : ''}`}>
                              {cartons}
                              {isMismatch && (
                                <span className="ml-1 text-xs text-yellow-600">
                                  (est: {item.estimatedTotalCartons})
                                </span>
                              )}
                            </span>
                          )
                        ) : (
                          cartons
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {item.qtyPerCarton}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium">
                        {hasActual && isAdmin ? (
                          <div className="flex flex-col items-end">
                            <span>{item.actualTotalQty}</span>
                            <span className="text-xs text-gray-500">
                              Prev: {item.estimatedTotalQty}
                            </span>
                          </div>
                        ) : (
                          totalQty
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-500">
                        {item.unit}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {formatCurrency(item.pricePerUnit)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {hasActual && isAdmin ? (
                          <div className="flex flex-col items-end">
                            <span>{formatCurrency(item.actualBillAmount || 0)}</span>
                            <span className="text-xs text-gray-500">
                              Prev: {formatCurrency(item.estimatedBillAmount || 0)}
                            </span>
                          </div>
                        ) : (
                          formatCurrency(billAmount || 0)
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-gray-900">
                        {hasActual && isAdmin ? (
                          <div className="flex flex-col items-end">
                            <span>{formatCurrency(item.actualTotalAmount || 0)}</span>
                            <span className="text-xs text-gray-500">
                              Prev: {formatCurrency(item.estimatedTotalAmount || 0)}
                            </span>
                          </div>
                        ) : (
                          formatCurrency(totalAmount || 0)
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {hasActual && isAdmin ? (
                          <div className="flex flex-col items-end">
                            <span>{(item.actualTotalCBM || 0).toFixed(3)}</span>
                            <span className="text-xs text-gray-500">
                              Prev: {(item.estimatedTotalCBM || 0).toFixed(3)}
                            </span>
                          </div>
                        ) : (
                          (totalCBM || 0).toFixed(3)
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {hasActual && isAdmin ? (
                          <div className="flex flex-col items-end">
                            <span>{(item.actualTotalWeight || 0).toFixed(1)}</span>
                            <span className="text-xs text-gray-500">
                              Prev: {(item.estimatedTotalWeight || 0).toFixed(1)}
                            </span>
                          </div>
                        ) : (
                          (totalWeight || 0).toFixed(1)
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {item.containerNumber}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {item.containerPosition || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          loadedCount === totalQRs ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {loadedCount}/{totalQRs} scanned
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
        </table>
      </div>
    </div>

    {/* Back Button */}
    <div className="mt-6">
<button 
  onClick={() => {
    const userRole = localStorage.getItem('user') 
      ? JSON.parse(localStorage.getItem('user')!).role 
      : 'admin';
    const dashboardPath = userRole === 'loader' ? '/loader' : '/';
    window.location.href = dashboardPath;
  }} 
  className="btn btn-secondary"
>
  Back to Dashboard
</button>
    </div>
  </div>
  );
}
