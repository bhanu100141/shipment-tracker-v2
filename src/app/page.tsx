'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatDate, formatCurrency, getStatusColor } from '@/lib/utils'

type UserRole = 'admin' | 'loader' | 'unloader' | null

interface DashboardItem {
  id: string
  estimatedTotalCartons: number
  estimatedTotalQty: number
  estimatedTotalAmount: number
  estimatedTotalCBM: number
  estimatedTotalWeight: number
  actualTotalCartons: number | null
  actualTotalQty: number | null
  actualTotalAmount: number | null
  actualTotalCBM: number | null
  actualTotalWeight: number | null
}

interface PlanningSheet {
  id: string
  planNumber: string
  status: string
  createdAt: string
  totalCBM: number
  totalWeight: number
  totalAmount: number
  totalCartons: number
  shops: Array<{
    id: string
    shopName: string
    items: DashboardItem[]
  }>
}

export default function Dashboard() {
  const [planningSheets, setPlanningSheets] = useState<PlanningSheet[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('ALL')
  const [userRole, setUserRole] = useState<UserRole>(null)

  useEffect(() => {
    fetchPlanningSheets()
  }, [])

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

  const fetchPlanningSheets = async () => {
    try {
      const response = await fetch('/api/planning')
      const data = await response.json()
      if (data.success) {
        setPlanningSheets(data.data)
      } else {
        setError(data.error)
      }
    } catch {
      setError('Failed to fetch planning sheets')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this planning sheet?')) {
      return
    }

    try {
      const response = await fetch(`/api/planning/${id}`, {
        method: 'DELETE'
      })
      const data = await response.json()
      if (data.success) {
        setPlanningSheets(sheets => sheets.filter(s => s.id !== id))
      } else {
        alert(data.error)
      }
    } catch {
      alert('Failed to delete planning sheet')
    }
  }

  const filteredSheets = filter === 'ALL'
    ? planningSheets
    : planningSheets.filter(s => s.status === filter)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Planning Sheets</h1>
          <p className="text-gray-600 mt-1">Manage your cargo shipments</p>
        </div>
        <Link
          href="/planning/new"
          className="btn btn-primary"
        >
          + New Planning Sheet
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {['ALL', 'DRAFT', 'LOADING', 'LOCKED', 'IN_TRANSIT', 'DELIVERED'].map(status => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
              filter === status
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {status.replace('_', ' ')}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
          {error}
        </div>
      )}

      {/* Planning Sheets List */}
      {filteredSheets.length === 0 ? (
        <div className="card text-center py-12">
          <svg
            className="w-12 h-12 mx-auto text-gray-400 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No planning sheets found</h3>
          <p className="text-gray-600 mb-4">Create your first planning sheet to get started</p>
          <Link href="/planning/new" className="btn btn-primary">
            Create Planning Sheet
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredSheets.map((sheet) => {
            const hasLoaderChanges = sheet.shops.some((shop) =>
              shop.items.some((item) =>
                item.actualTotalCartons !== null &&
                (
                  item.actualTotalCartons !== item.estimatedTotalCartons ||
                  (item.actualTotalQty ?? item.estimatedTotalQty) !== item.estimatedTotalQty ||
                  (item.actualTotalAmount ?? item.estimatedTotalAmount) !== item.estimatedTotalAmount ||
                  (item.actualTotalCBM ?? item.estimatedTotalCBM) !== item.estimatedTotalCBM ||
                  (item.actualTotalWeight ?? item.estimatedTotalWeight) !== item.estimatedTotalWeight
                )
              )
            )

            // Recalculate totals using latest item-level values for admin display
            let recalculatedTotalCBM = 0
            let recalculatedTotalWeight = 0
            let recalculatedTotalAmount = 0
            let recalculatedTotalCartons = 0

            sheet.shops.forEach((shop) => {
              shop.items.forEach((item) => {
                const totalCBM = item.actualTotalCBM ?? item.estimatedTotalCBM
                const totalWeight = item.actualTotalWeight ?? item.estimatedTotalWeight
                const totalAmount = item.actualTotalAmount ?? item.estimatedTotalAmount
                const totalCartons = item.actualTotalCartons ?? item.estimatedTotalCartons

                recalculatedTotalCBM += totalCBM
                recalculatedTotalWeight += totalWeight
                recalculatedTotalAmount += totalAmount
                recalculatedTotalCartons += totalCartons
              })
            })

            const isAdmin = userRole === 'admin'

            return (
              <div key={sheet.id} className="card">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-lg">{sheet.planNumber}</h3>
                      <span className={`status-badge ${getStatusColor(sheet.status)}`}>
                        {sheet.status.replace('_', ' ')}
                      </span>
                      {userRole === 'admin' && hasLoaderChanges && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          Loader changes
                        </span>
                      )}
                    </div>
                    <p className="text-gray-600 text-sm">
                      Created {formatDate(sheet.createdAt)} • {sheet.shops.length} shop(s) • {sheet.totalCartons} cartons
                    </p>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 text-center lg:text-right">
                    <div>
                      {isAdmin && hasLoaderChanges ? (
                        <div className="flex flex-col items-center lg:items-end">
                          <div className="text-lg font-semibold">{recalculatedTotalCBM.toFixed(2)}</div>
                          <div className="text-xs text-gray-500">
                            Prev: {sheet.totalCBM.toFixed(2)} CBM
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="text-lg font-semibold">{sheet.totalCBM.toFixed(2)}</div>
                          <div className="text-xs text-gray-500">CBM</div>
                        </>
                      )}
                    </div>
                    <div>
                      {isAdmin && hasLoaderChanges ? (
                        <div className="flex flex-col items-center lg:items-end">
                          <div className="text-lg font-semibold">{recalculatedTotalWeight.toFixed(1)}</div>
                          <div className="text-xs text-gray-500">
                            Prev: {sheet.totalWeight.toFixed(1)} KG
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="text-lg font-semibold">{sheet.totalWeight.toFixed(1)}</div>
                          <div className="text-xs text-gray-500">KG</div>
                        </>
                      )}
                    </div>
                    <div>
                      {isAdmin && hasLoaderChanges ? (
                        <div className="flex flex-col items-center lg:items-end">
                          <div className="text-lg font-semibold">{formatCurrency(recalculatedTotalAmount)}</div>
                          <div className="text-xs text-gray-500">
                            Prev: {formatCurrency(sheet.totalAmount)}
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="text-lg font-semibold">{formatCurrency(sheet.totalAmount)}</div>
                          <div className="text-xs text-gray-500">Amount</div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 lg:flex-col">
                    <Link
                      href={`/planning/${sheet.id}`}
                      className="btn btn-secondary flex-1 lg:flex-none"
                    >
                      View Details
                    </Link>
                    <Link
                      href={`/planning/${sheet.id}/qr`}
                      className="btn btn-secondary flex-1 lg:flex-none"
                    >
                      QR Codes
                    </Link>
                    {sheet.status === 'DRAFT' && (
                      <button
                        onClick={() => handleDelete(sheet.id)}
                        className="btn btn-danger flex-1 lg:flex-none"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
