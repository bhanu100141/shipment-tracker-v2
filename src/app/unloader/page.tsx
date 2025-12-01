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

export default function UnloaderDashboard() {
  const router = useRouter()
  const [planningSheets, setPlanningSheets] = useState<PlanningSheet[]>([])
  const [loading, setLoading] = useState(true)
  const [authChecked, setAuthChecked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'LOADED' | 'DELIVERED'>('LOADED')

  // Check authentication on component mount
  useEffect(() => {
    console.log('UnloaderDashboard: Checking authentication...')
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
      
      if (!['unloader', 'admin'].includes(payload.role)) {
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
        const response = await fetch('/api/planning?status=LOADED,DELIVERED', {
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
            sheet.status === 'LOADED' || sheet.status === 'DELIVERED'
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
  }, [authChecked, filter])
  
  const handleStatusUpdate = async (id: string, newStatus: 'DELIVERED') => {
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

  const filteredSheets = planningSheets.filter(sheet => 
    filter === 'LOADED' ? sheet.status === 'LOADED' : sheet.status === 'DELIVERED'
  )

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
        <h1 className="text-2xl font-bold text-gray-900">Unloader Dashboard</h1>
        <p className="text-gray-600 mt-1">Manage delivery operations</p>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {['LOADED', 'DELIVERED'].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status as 'LOADED' | 'DELIVERED')}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
              filter === status
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-lg">
          <p className="font-semibold">Error:</p>
          <p>{error}</p>
        </div>
      )}

      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        {filteredSheets.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No {filter.toLowerCase()} shipments found.
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {filteredSheets.map((sheet) => (
              <li key={sheet.id} className="hover:bg-gray-50">
                <div className="px-4 py-4 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <p className="text-sm font-medium text-blue-600 truncate">
                        {sheet.planNumber}
                      </p>
                      <span className={`ml-2 px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        sheet.status === 'DELIVERED' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {sheet.status}
                      </span>
                    </div>
                    <div className="ml-2 flex-shrink-0 flex">
                      <p className="text-sm text-gray-500">
                        {formatDate(sheet.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 sm:flex sm:justify-between">
                    <div className="sm:flex">
                      <p className="flex items-center text-sm text-gray-500">
                        <span className="font-medium">{sheet.shops.length}</span>
                        <span className="ml-1">shops</span>
                      </p>
                      <p className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0 sm:ml-6">
                        <span className="font-medium">{sheet.totalCartons}</span>
                        <span className="ml-1">cartons</span>
                      </p>
                      <p className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0 sm:ml-6">
                        <span className="font-medium">{sheet.totalCBM.toFixed(2)}</span>
                        <span className="ml-1">CBM</span>
                      </p>
                      <p className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0 sm:ml-6">
                        <span className="font-medium">{sheet.totalWeight.toFixed(2)}</span>
                        <span className="ml-1">kg</span>
                      </p>
                    </div>
                    <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                      <span className="font-medium">{formatCurrency(sheet.totalAmount)}</span>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end space-x-3">
                    <Link
                      href={`/planning/${sheet.id}`}
                      className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      View Details
                    </Link>
                    {sheet.status === 'LOADED' && (
                      <button
                        onClick={() => handleStatusUpdate(sheet.id, 'DELIVERED')}
                        className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                      >
                        Mark as Delivered
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
