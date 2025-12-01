'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { formatDate, formatCurrency, getStatusColor } from '@/lib/utils'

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
    items: Array<{
      id: string
    }>
  }>
}

export default function LoaderDashboard() {
  const router = useRouter()
  const [planningSheets, setPlanningSheets] = useState<PlanningSheet[]>([])
  const [loading, setLoading] = useState(true)
  const [authChecked, setAuthChecked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'DRAFT' | 'LOADING'>('DRAFT')

  // Check authentication on component mount
  useEffect(() => {
    console.log('LoaderDashboard: Checking authentication...')
    const token = localStorage.getItem('authToken')
    console.log('Token from localStorage:', token ? 'exists' : 'missing')
    
    if (!token) {
      console.log('No token found, redirecting to login')
      router.push('/login')
      return
    }
    
    // Verify token is valid
    try {
      console.log('Verifying token...')
      const payload = JSON.parse(atob(token.split('.')[1]))
      console.log('Token payload:', payload)
      
      if (!['loader', 'admin'].includes(payload.role)) {
        console.log(`Access denied: User role '${payload.role}' is not authorized for this page`)
        router.push('/unauthorized')
        return
      }
      
      console.log('Authentication successful, role:', payload.role)
      setAuthChecked(true)
    } catch (error) {
      console.error('Invalid token:', error)
      localStorage.removeItem('authToken')
      router.push('/login')
    }
  }, [router])

  // Fetch planning sheets after auth is verified
  useEffect(() => {
    if (!authChecked) return
    
    console.log('Auth checked, fetching planning sheets...')
    const fetchData = async () => {
      try {
        console.log('Fetching planning sheets...')
        const token = localStorage.getItem('authToken')
        const response = await fetch('/api/planning?status=DRAFT,LOADING', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })
        
        console.log('API Response status:', response.status)
        
        if (!response.ok) {
          const errorText = await response.text()
          console.error('API Error:', errorText)
          throw new Error(`Failed to fetch planning sheets: ${response.status} ${response.statusText}`)
        }
        
        const data = await response.json()
        console.log('API Response data:', data)
        
        if (data.success) {
          const filteredSheets = data.data.filter((sheet: PlanningSheet) => 
            sheet.status === 'DRAFT' || sheet.status === 'LOADING'
          )
          console.log('Filtered sheets:', filteredSheets)
          setPlanningSheets(filteredSheets)
        } else {
          console.error('API Error:', data.error)
          setError(data.error || 'Failed to load planning sheets')
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred'
        console.error('Error in fetchData:', errorMessage)
        setError(errorMessage)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [authChecked])
  
  const handleStatusUpdate = async (id: string, newStatus: 'LOADING' | 'LOADED' | 'LOCKED') => {
    try {
      const token = localStorage.getItem('authToken')
      if (!token) {
        throw new Error('Authentication token not found')
      }

      console.log(`Updating status for sheet ${id} to ${newStatus}`)
      const response = await fetch(`/api/planning/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        console.error('API Error:', data)
        throw new Error(data.error || 'Failed to update status')
      }

      if (data.success) {
        // Update local state
        setPlanningSheets(sheets => 
          sheets.map(sheet => 
            sheet.id === id ? { ...sheet, status: newStatus } : sheet
          )
        )
      } else {
        throw new Error(data.error || 'Failed to update status')
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred'
      console.error('Status update error:', error)
      setError(`Failed to update status: ${errorMessage}`)
    }
  }


  const filteredSheets = planningSheets.filter(sheet => sheet.status === filter)

  if (loading || !authChecked) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        <div className="text-lg">Loading dashboard...</div>
        {error && (
          <div className="mt-4 p-4 bg-red-100 text-red-700 rounded-lg">
            <p className="font-semibold">Error:</p>
            <p>{error}</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Loader Dashboard</h1>
        <p className="text-gray-600 mt-1">Manage loading operations</p>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {['DRAFT', 'LOADING'].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status as 'DRAFT' | 'LOADING')}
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
          <svg className="w-12 h-12 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No {filter.toLowerCase()} sheets found</h3>
          <p className="text-gray-600">
            {filter === 'DRAFT' 
              ? 'No draft sheets available for loading.' 
              : 'No sheets are currently being loaded.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredSheets.map(sheet => (
            <div key={sheet.id} className="card">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg">{sheet.planNumber}</h3>
                    <span className={`status-badge ${getStatusColor(sheet.status)}`}>
                      {sheet.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm">
                    Created {formatDate(sheet.createdAt)} • {sheet.shops.length} shop(s) • {sheet.totalCartons} cartons
                  </p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 text-center lg:text-right">
                  <div>
                    <div className="text-lg font-semibold">{sheet.totalCBM.toFixed(2)}</div>
                    <div className="text-xs text-gray-500">CBM</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold">{sheet.totalWeight.toFixed(1)}</div>
                    <div className="text-xs text-gray-500">KG</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold">{formatCurrency(sheet.totalAmount)}</div>
                    <div className="text-xs text-gray-500">Amount</div>
                  </div>
                </div>

                {/* Actions - Only show View Details button */}
                <div className="flex gap-2 flex-wrap">
                  <Link
                    href={`/planning/${sheet.id}`}
                    className="btn btn-secondary flex-1 lg:flex-none"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
