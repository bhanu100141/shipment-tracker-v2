'use client'

import { useState, useEffect, use, useMemo } from 'react'
import Link from 'next/link'
import QRCode from 'qrcode'
import { getQRStatusColor } from '@/lib/utils'

interface QRCodeData {
  id: string
  qrData: string
  cartonNumber: number
  totalCartons: number
  status: string
  shopName: string
  itemNumber: string
  itemDetail: string
  containerNumber: string
  containerPosition: string | null
}

export default function QRCodesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [planNumber, setPlanNumber] = useState('')
  const [qrCodes, setQRCodes] = useState<QRCodeData[]>([])
  const [qrImages, setQRImages] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('ALL')
  
  // Track duplicates in QR codes
  const { uniqueQRCodes, duplicates } = useMemo(() => {
    const unique = new Map<string, QRCodeData>()
    const dupes: QRCodeData[] = []
    
    qrCodes.forEach(qr => {
      const key = `${qr.itemNumber}-${qr.cartonNumber}`
      if (unique.has(key)) {
        dupes.push(qr)
      } else {
        unique.set(key, qr)
      }
    })
    
    return {
      uniqueQRCodes: Array.from(unique.values()),
      duplicates: dupes
    }
  }, [qrCodes])
  
  // Log QR code statistics
  useEffect(() => {
    if (qrCodes.length > 0) {
      console.group('QR Code Statistics')
      console.log(`Total QR Codes: ${qrCodes.length}`)
      console.log(`Unique QR Codes: ${uniqueQRCodes.length}`)
      console.log(`Duplicate QR Codes: ${duplicates.length}`)
      
      if (duplicates.length > 0) {
        console.group('Duplicate QR Codes:')
        const duplicateMap = duplicates.reduce((acc, qr) => {
          const key = `${qr.itemNumber}-${qr.cartonNumber}`
          acc[key] = (acc[key] || 1) + 1
          return acc
        }, {} as Record<string, number>)
        
        Object.entries(duplicateMap).forEach(([key, count]) => {
          console.log(`${key}: ${count} total occurrences`)
        })
        console.groupEnd()
      }
      
      console.log('Sample QR Codes (first 5):', 
        qrCodes.slice(0, 5).map(qr => ({
          id: qr.id,
          itemNumber: qr.itemNumber,
          cartonNumber: qr.cartonNumber,
          totalCartons: qr.totalCartons,
          status: qr.status
        }))
      )
      console.groupEnd()
    }
  }, [qrCodes, uniqueQRCodes.length, duplicates.length])

  useEffect(() => {
    fetchQRCodes()
  }, [id])

  useEffect(() => {
    generateQRImages()
  }, [qrCodes])

  const fetchQRCodes = async () => {
    try {
      const response = await fetch(`/api/planning/${id}/qr`)
      const data = await response.json()
      if (data.success) {
        setPlanNumber(data.data.planNumber)
        setQRCodes(data.data.qrCodes)
      } else {
        setError(data.error)
      }
    } catch {
      setError('Failed to fetch QR codes')
    } finally {
      setLoading(false)
    }
  }

  const generateQRImages = async () => {
    const images: Record<string, string> = {}
    for (const qr of qrCodes) {
      try {
        const dataUrl = await QRCode.toDataURL(qr.qrData, {
          width: 150,
          margin: 1,
          errorCorrectionLevel: 'M'
        })
        images[qr.id] = dataUrl
      } catch (err) {
        console.error('Error generating QR code:', err)
      }
    }
    setQRImages(images)
  }

  const handlePrint = () => {
    window.print()
  }

  const filteredQRCodes = useMemo(() => 
    filter === 'ALL' 
      ? uniqueQRCodes 
      : uniqueQRCodes.filter(qr => qr.status === filter)
  , [filter, uniqueQRCodes])

  // Group by shop for organized display
  const groupedByShop = useMemo(() => {
    return filteredQRCodes.reduce((acc, qr) => {
      if (!acc[qr.shopName]) {
        acc[qr.shopName] = []
      }
      acc[qr.shopName].push(qr)
      return acc
    }, {} as Record<string, QRCodeData[]>)
  }, [filteredQRCodes])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading QR codes...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-red-50 text-red-600 p-4 rounded-lg">
          {error}
        </div>
        <Link href={`/planning/${id}`} className="btn btn-secondary mt-4">
          Back to Planning Sheet
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header - Hidden on print */}
      <div className="no-print">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">QR Codes - {planNumber}</h1>
            <p className="text-gray-600 mt-1">{qrCodes.length} QR codes generated</p>
          </div>
          <div className="flex gap-2">
            <Link href={`/planning/${id}`} className="btn btn-secondary">
              Back to Details
            </Link>
            <button onClick={handlePrint} className="btn btn-primary">
              Print All QR Codes
            </button>
          </div>
        </div>

        {/* Filter */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {['ALL', 'PENDING', 'LOADED', 'RECEIVED', 'DELIVERED'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
                filter === status
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Summary */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="card text-center">
            <div className="text-2xl font-bold">{qrCodes.filter(q => q.status === 'PENDING').length}</div>
            <div className="text-sm text-gray-500">Pending</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-bold text-blue-600">{qrCodes.filter(q => q.status === 'LOADED').length}</div>
            <div className="text-sm text-gray-500">Loaded</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-bold text-green-600">{qrCodes.filter(q => q.status === 'RECEIVED').length}</div>
            <div className="text-sm text-gray-500">Received</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-bold text-emerald-600">{qrCodes.filter(q => q.status === 'DELIVERED').length}</div>
            <div className="text-sm text-gray-500">Delivered</div>
          </div>
        </div>
      </div>

      {/* QR Labels Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 print:grid-cols-3 print:gap-2">
        {Object.entries(groupedByShop).map(([shopName, shopQRCodes]) => {
          // Create a Set to track unique QR codes
          const uniqueQRCodes = Array.from(new Map(
            shopQRCodes.map(qr => [
              `${qr.itemNumber}-${qr.cartonNumber}`, // Unique key for each QR code
              qr
            ])
          ).values());

          return uniqueQRCodes.map(qr => (
            <div
              key={`${qr.id}-${qr.cartonNumber}`} // Ensure unique key
              className="qr-label card p-4 text-center border-2 border-gray-200 print:p-2 print:border"
            >
              {/* QR Image */}
              {qrImages[qr.id] && (
                <img
                  src={qrImages[qr.id]}
                  alt={`QR Code for ${qr.itemNumber} - Carton ${qr.cartonNumber}`}
                  className="mx-auto mb-2"
                  style={{ width: '120px', height: '120px' }}
                />
              )}

              {/* Labels */}
              <div className="text-xs space-y-1">
                <div className="font-bold text-base">{shopName}</div>
                <div className="font-medium">{qr.itemNumber}</div>
                <div className="text-gray-600 truncate" title={qr.itemDetail}>
                  {qr.itemDetail}
                </div>
                <div className="font-semibold">
                  Carton {qr.cartonNumber} of {qr.totalCartons}
                </div>
                <div className="text-gray-500">
                  Container: {qr.containerNumber}
                  {qr.containerPosition && ` - ${qr.containerPosition}`}
                </div>

                {/* Status Badge - Hidden on print */}
                <div className="no-print mt-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      getQRStatusColor(qr.status)
                    }`}
                  >
                    {qr.status}
                  </span>
                </div>
              </div>
            </div>
          ))
        })}
      </div>

      {filteredQRCodes.length === 0 && (
        <div className="card text-center py-12">
          <p className="text-gray-600">No QR codes match the selected filter</p>
        </div>
      )}

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 10mm;
          }

          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .qr-label {
            page-break-inside: avoid;
            break-inside: avoid;
          }
        }
      `}</style>
    </div>
  )
}
