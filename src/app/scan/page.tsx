'use client'

import { useState, useEffect, useRef } from 'react'
import { Html5QrcodeScanner } from 'html5-qrcode'
import { formatCurrency, getQRStatusColor } from '@/lib/utils'

interface ScannedItem {
  id: string
  qrData: string
  cartonNumber: number
  totalCartons: number
  status: string
  scannedAtSource: string | null
  scannedAtDestination: string | null
  item: {
    id: string
    itemNumber: string
    itemDetail: string
    containerNumber: string
    containerPosition: string | null
    estimatedTotalCartons: number
    actualTotalCartons: number | null
    pricePerUnit: number
    shop: {
      shopName: string
      planningSheet: {
        planNumber: string
        status: string
      }
    }
  }
}

export default function ScanPage() {
  const [location, setLocation] = useState<'SOURCE' | 'DESTINATION'>('SOURCE')
  const [scanning, setScanning] = useState(false)
  const [scannedItem, setScannedItem] = useState<ScannedItem | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [scanStatus, setScanStatus] = useState<{
    status: 'idle' | 'scanning' | 'scanned' | 'error';
    message: string;
  }>({ status: 'idle', message: '' });
  const scannerRef = useRef<Html5QrcodeScanner | null>(null)

  // For warehouse updates
  const [actualCartons, setActualCartons] = useState<number>(0)
  const [containerPosition, setContainerPosition] = useState<string>('')

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error)
      }
    }
  }, [])

  const startScanning = () => {
    setScanning(true)
    setError(null)
    setSuccess(null)
    setScannedItem(null)

    setTimeout(() => {
      scannerRef.current = new Html5QrcodeScanner(
        'qr-reader',
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        false
      )

      scannerRef.current.render(
        async (decodedText) => {
          await handleScan(decodedText)
          if (scannerRef.current) {
            scannerRef.current.clear().catch(console.error)
          }
          setScanning(false)
        },
        (errorMessage) => {
          // Ignore scan errors (they're normal when no QR in view)
          console.log('Scan error:', errorMessage)
        }
      )
    }, 100)
  }

  const stopScanning = () => {
    if (scannerRef.current) {
      scannerRef.current.clear().catch(console.error)
    }
    setScanning(false)
  }

  const handleScan = async (qrData: string) => {
    setLoading(true);
    setError(null);
    setScanStatus({ status: 'scanning', message: 'Processing QR code...' });

    try {
      // First lookup the QR code
      const lookupResponse = await fetch(`/api/scan?qrData=${encodeURIComponent(qrData)}`);
      const lookupData = await lookupResponse.json();

      if (!lookupData.success) {
        const errorMsg = lookupData.error || 'QR code not found';
        setError(errorMsg);
        setScanStatus({ status: 'error', message: errorMsg });
        return;
      }

      const { data: qrCode } = lookupData;

      // Check if already scanned based on location
      if ((location === 'SOURCE' && qrCode.status === 'LOADED') || 
          (location === 'DESTINATION' && qrCode.status === 'RECEIVED')) {
        const statusMessage = `QR code already ${location === 'SOURCE' ? 'loaded' : 'received'}`;
        setScanStatus({ status: 'error', message: statusMessage });
        setError(statusMessage);
        return;
      }

      setScannedItem(qrCode);
      setActualCartons(qrCode.item.actualTotalCartons || qrCode.item.estimatedTotalCartons);
      setContainerPosition(qrCode.item.containerPosition || '');
      setScanStatus({ status: 'scanned', message: 'QR code scanned successfully' });

    } catch (err) {
      console.error('Scan error:', err);
      const errorMsg = 'Failed to process QR code';
      setError(errorMsg);
      setScanStatus({ status: 'error', message: errorMsg });
    } finally {
      setLoading(false);
    }
  }

  const confirmScan = async () => {
    if (!scannedItem) return;

    setLoading(true);
    setError(null);
    setScanStatus({ status: 'scanning', message: 'Confirming scan...' });

    try {
      // Record the scan
      const scanResponse = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          qrData: scannedItem.qrData,
          location,
          scannedBy: 'Warehouse Staff' // Could be made dynamic with auth
        })
      });

      const scanData = await scanResponse.json();

      if (!scanData.success) {
        setError(scanData.error);
        setScanStatus({ status: 'error', message: scanData.error || 'Scan failed' });
        return;
      }

      // If at source and cartons changed, update the item
      if (location === 'SOURCE') {
        const needsUpdate =
          actualCartons !== scannedItem.item.estimatedTotalCartons ||
          containerPosition !== (scannedItem.item.containerPosition || '');

        if (needsUpdate) {
          const updateResponse = await fetch(`/api/items/${scannedItem.item.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              actualTotalCartons: actualCartons,
              containerPosition: containerPosition || undefined
            })
          });

          const updateData = await updateResponse.json();

          if (!updateData.success) {
            const errorMsg = updateData.error || 'Failed to update item details';
            setError(errorMsg);
            setScanStatus({ status: 'error', message: errorMsg });
            return;
          }
        }
      }

      const successMsg = location === 'SOURCE' ? 'Item loaded successfully!' : 'Item received successfully!';
      setSuccess(successMsg);
      setScanStatus({ status: 'scanned', message: successMsg });
      
      // Reset after a delay
      setTimeout(() => {
        setScannedItem(null);
        setScanStatus({ status: 'idle', message: '' });
      }, 2000);

    } catch (err) {
      console.error('Confirmation error:', err);
      const errorMsg = 'Failed to confirm scan';
      setError(errorMsg);
      setScanStatus({ status: 'error', message: errorMsg });
    } finally {
      setLoading(false);
    }
  }

  const resetScan = () => {
    setScannedItem(null);
    setError(null);
    setSuccess(null);
    setScanStatus({ status: 'idle', message: '' });
    setLoading(false);
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      {/* Status Message */}
      {scanStatus.message && (
        <div className={`mb-4 p-3 rounded-lg text-center ${
          scanStatus.status === 'error' 
            ? 'bg-red-100 text-red-700' 
            : scanStatus.status === 'scanned'
              ? 'bg-green-100 text-green-700'
              : 'bg-blue-100 text-blue-700'
        }`}>
          {scanStatus.message}
        </div>
      )}
      
      {/* Location Toggle */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setLocation('SOURCE')}
          className={`flex-1 py-4 rounded-lg font-medium text-lg ${
            location === 'SOURCE'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600'
          }`}
        >
          Source (Loading)
        </button>
        <button
          onClick={() => setLocation('DESTINATION')}
          className={`flex-1 py-4 rounded-lg font-medium text-lg ${
            location === 'DESTINATION'
              ? 'bg-green-600 text-white'
              : 'bg-gray-100 text-gray-600'
          }`}
        >
          Destination (Unloading)
        </button>
      </div>

      {/* Success Message */}
      {success && (
        <div className="bg-green-50 text-green-700 p-4 rounded-lg mb-6 flex items-center gap-3">
          <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <div>
            <div className="font-medium">{success}</div>
            <button onClick={startScanning} className="text-sm underline mt-1">
              Scan another
            </button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
          {error}
          <button onClick={resetScan} className="block text-sm underline mt-2">
            Try again
          </button>
        </div>
      )}

      {/* Scanner */}
      {!scannedItem && !success && (
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 text-center">
            {location === 'SOURCE' ? 'Scan to Load Item' : 'Scan to Receive Item'}
          </h2>

          {scanning ? (
            <div>
              <div id="qr-reader" className="qr-scanner-container"></div>
              <button
                onClick={stopScanning}
                className="btn btn-secondary w-full mt-4"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={startScanning}
              className="btn btn-primary w-full py-6 text-lg"
            >
              <svg className="w-8 h-8 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
              Start Scanning
            </button>
          )}
        </div>
      )}

      {/* Scanned Item Details */}
      {scannedItem && (
        <div className="card">
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-lg font-semibold">Scanned Item</h2>
            <span className={`status-badge ${getQRStatusColor(scannedItem.status)}`}>
              {scannedItem.status}
            </span>
          </div>

          <div className="space-y-4">
            {/* Item Info */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-gray-500">Plan Number</div>
                  <div className="font-medium">{scannedItem.item.shop.planningSheet.planNumber}</div>
                </div>
                <div>
                  <div className="text-gray-500">Shop</div>
                  <div className="font-medium">{scannedItem.item.shop.shopName}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-gray-500">Item</div>
                  <div className="font-medium">{scannedItem.item.itemNumber}</div>
                  <div className="text-sm text-gray-600">{scannedItem.item.itemDetail}</div>
                </div>
                <div>
                  <div className="text-gray-500">Carton</div>
                  <div className="font-medium text-lg">
                    {scannedItem.cartonNumber} of {scannedItem.totalCartons}
                  </div>
                </div>
                <div>
                  <div className="text-gray-500">Price/Unit</div>
                  <div className="font-medium">{formatCurrency(scannedItem.item.pricePerUnit)}</div>
                </div>
              </div>
            </div>

            {/* Container Info */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-sm text-blue-700 mb-2">Container Location</div>
              <div className="text-2xl font-bold text-blue-800">
                {scannedItem.item.containerNumber}
                {scannedItem.item.containerPosition && ` - ${scannedItem.item.containerPosition}`}
              </div>
            </div>

            {/* Source: Allow updating cartons and position */}
            {location === 'SOURCE' && (
              <div className="border-t pt-4">
                <h3 className="font-medium mb-3">Update Details (if different)</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Actual Total Cartons</label>
                    <input
                      type="number"
                      min="1"
                      value={actualCartons}
                      onChange={(e) => setActualCartons(parseInt(e.target.value) || 1)}
                      className="form-input"
                    />
                    {actualCartons !== scannedItem.item.estimatedTotalCartons && (
                      <div className="text-xs text-orange-600 mt-1">
                        Was: {scannedItem.item.estimatedTotalCartons}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Position</label>
                    <select
                      value={containerPosition}
                      onChange={(e) => setContainerPosition(e.target.value)}
                      className="form-input"
                    >
                      <option value="">Select...</option>
                      <option value="Left">Left</option>
                      <option value="Right">Right</option>
                      <option value="Top">Top</option>
                      <option value="Bottom">Bottom</option>
                      <option value="Center">Center</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                onClick={resetScan}
                className="btn btn-secondary flex-1"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                onClick={confirmScan}
                className={`btn flex-1 ${location === 'SOURCE' ? 'btn-primary' : 'btn-success'}`}
                disabled={loading}
              >
                {loading ? 'Processing...' : location === 'SOURCE' ? 'Confirm Loaded' : 'Confirm Received'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instructions */}
      {!scanning && !scannedItem && !success && (
        <div className="mt-6 text-center text-gray-600">
          <p className="mb-2">
            {location === 'SOURCE'
              ? 'Scan QR codes on cartons as you load them into the container.'
              : 'Scan QR codes to verify items received at the destination.'}
          </p>
          <p className="text-sm">
            Make sure the QR code is clearly visible and well-lit.
          </p>
        </div>
      )}
    </div>
  )
}
