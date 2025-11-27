'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { calculateItemTotals, formatCurrency } from '@/lib/utils'

interface ItemForm {
  id: string
  itemNumber: string
  itemDetail: string
  totalCartons: number
  qtyPerCarton: number
  unit: string
  pricePerUnit: number
  discount: number
  freightAndPackaging: number
  deposit: number
  cbmPerCarton: number
  kgPerCarton: number
  containerNumber: string
  containerPosition: string
}

interface ShopForm {
  id: string
  shopName: string
  items: ItemForm[]
}

const emptyItem = (): ItemForm => ({
  id: Math.random().toString(36).substr(2, 9),
  itemNumber: '',
  itemDetail: '',
  totalCartons: 1,
  qtyPerCarton: 1,
  unit: 'BOX',
  pricePerUnit: 0,
  discount: 0,
  freightAndPackaging: 0,
  deposit: 0,
  cbmPerCarton: 0,
  kgPerCarton: 0,
  containerNumber: 'I3',
  containerPosition: ''
})

const emptyShop = (): ShopForm => ({
  id: Math.random().toString(36).substr(2, 9),
  shopName: '',
  items: [emptyItem()]
})

export default function NewPlanningSheet() {
  const router = useRouter()
  const [shops, setShops] = useState<ShopForm[]>([emptyShop()])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addShop = () => {
    setShops([...shops, emptyShop()])
  }

  const removeShop = (shopId: string) => {
    if (shops.length > 1) {
      setShops(shops.filter(s => s.id !== shopId))
    }
  }

  const updateShop = (shopId: string, field: string, value: string) => {
    setShops(shops.map(s =>
      s.id === shopId ? { ...s, [field]: value } : s
    ))
  }

  const addItem = (shopId: string) => {
    setShops(shops.map(s =>
      s.id === shopId ? { ...s, items: [...s.items, emptyItem()] } : s
    ))
  }

  const removeItem = (shopId: string, itemId: string) => {
    setShops(shops.map(s =>
      s.id === shopId
        ? { ...s, items: s.items.filter(i => i.id !== itemId) }
        : s
    ))
  }

  const updateItem = (shopId: string, itemId: string, field: string, value: string | number) => {
    setShops(shops.map(s =>
      s.id === shopId
        ? {
            ...s,
            items: s.items.map(i =>
              i.id === itemId ? { ...i, [field]: value } : i
            )
          }
        : s
    ))
  }

  const getItemCalcs = (item: ItemForm) => {
    return calculateItemTotals({
      totalCartons: item.totalCartons,
      qtyPerCarton: item.qtyPerCarton,
      pricePerUnit: item.pricePerUnit,
      cbmPerCarton: item.cbmPerCarton,
      kgPerCarton: item.kgPerCarton,
      discount: item.discount,
      freightAndPackaging: item.freightAndPackaging,
      deposit: item.deposit
    })
  }

  const getTotals = () => {
    let totalCBM = 0
    let totalWeight = 0
    let totalAmount = 0
    let totalCartons = 0

    shops.forEach(shop => {
      shop.items.forEach(item => {
        const calcs = getItemCalcs(item)
        totalCBM += calcs.totalCBM
        totalWeight += calcs.totalWeight
        totalAmount += calcs.totalAmount
        totalCartons += item.totalCartons
      })
    })

    return { totalCBM, totalWeight, totalAmount, totalCartons }
  }

  const handleSubmit = async () => {
    // Validate
    for (const shop of shops) {
      if (!shop.shopName.trim()) {
        setError('Please enter a shop name for all shops')
        return
      }
      for (const item of shop.items) {
        if (!item.itemNumber.trim() || !item.itemDetail.trim()) {
          setError('Please fill in item number and detail for all items')
          return
        }
      }
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/planning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shops: shops.map(shop => ({
            shopName: shop.shopName,
            items: shop.items.map(item => ({
              itemNumber: item.itemNumber,
              itemDetail: item.itemDetail,
              totalCartons: Number(item.totalCartons),
              qtyPerCarton: Number(item.qtyPerCarton),
              unit: item.unit,
              pricePerUnit: Number(item.pricePerUnit),
              discount: Number(item.discount),
              freightAndPackaging: Number(item.freightAndPackaging),
              deposit: Number(item.deposit),
              cbmPerCarton: Number(item.cbmPerCarton),
              kgPerCarton: Number(item.kgPerCarton),
              containerNumber: item.containerNumber,
              containerPosition: item.containerPosition || null
            }))
          }))
        })
      })

      const data = await response.json()

      if (data.success) {
        router.push(`/planning/${data.data.id}`)
      } else {
        setError(data.error)
      }
    } catch {
      setError('Failed to create planning sheet')
    } finally {
      setLoading(false)
    }
  }

  const totals = getTotals()

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">New Planning Sheet</h1>
        <p className="text-gray-600 mt-1">Add shops and their items to create a planning sheet</p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
          {error}
        </div>
      )}

      {/* Shops */}
      <div className="space-y-6">
        {shops.map((shop, shopIndex) => (
          <div key={shop.id} className="card">
            {/* Shop Header */}
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Shop Name *
                </label>
                <input
                  type="text"
                  value={shop.shopName}
                  onChange={(e) => updateShop(shop.id, 'shopName', e.target.value)}
                  placeholder="e.g., AN, 3145"
                  className="form-input"
                />
              </div>
              {shops.length > 1 && (
                <button
                  onClick={() => removeShop(shop.id)}
                  className="btn btn-danger mt-6"
                >
                  Remove Shop
                </button>
              )}
            </div>

            {/* Items */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900">Items for {shop.shopName || `Shop ${shopIndex + 1}`}</h3>

              {shop.items.map((item, itemIndex) => (
                <div key={item.id} className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="font-medium">Item {itemIndex + 1}</h4>
                    {shop.items.length > 1 && (
                      <button
                        onClick={() => removeItem(shop.id, item.id)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  {/* Row 1: Item Number, Detail, Container */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Item Number *</label>
                      <input
                        type="text"
                        value={item.itemNumber}
                        onChange={(e) => updateItem(shop.id, item.id, 'itemNumber', e.target.value)}
                        placeholder="BOSS-1932"
                        className="form-input"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1">Item Detail *</label>
                      <input
                        type="text"
                        value={item.itemDetail}
                        onChange={(e) => updateItem(shop.id, item.id, 'itemDetail', e.target.value)}
                        placeholder="PLASTIC HAIR CLIP 24PCS/BOX"
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Container No.</label>
                      <input
                        type="text"
                        value={item.containerNumber}
                        onChange={(e) => updateItem(shop.id, item.id, 'containerNumber', e.target.value)}
                        placeholder="I3"
                        className="form-input"
                      />
                    </div>
                  </div>

                  {/* Row 2: Quantity fields */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Total Cartons</label>
                      <input
                        type="number"
                        min="1"
                        value={item.totalCartons}
                        onChange={(e) => updateItem(shop.id, item.id, 'totalCartons', parseInt(e.target.value) || 1)}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Qty/Carton</label>
                      <input
                        type="number"
                        min="1"
                        value={item.qtyPerCarton}
                        onChange={(e) => updateItem(shop.id, item.id, 'qtyPerCarton', parseInt(e.target.value) || 1)}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Unit</label>
                      <select
                        value={item.unit}
                        onChange={(e) => updateItem(shop.id, item.id, 'unit', e.target.value)}
                        className="form-input"
                      >
                        <option value="BOX">BOX</option>
                        <option value="DOZ">DOZ</option>
                        <option value="PCS">PCS</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Price/Unit</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.pricePerUnit}
                        onChange={(e) => updateItem(shop.id, item.id, 'pricePerUnit', parseFloat(e.target.value) || 0)}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Position</label>
                      <select
                        value={item.containerPosition}
                        onChange={(e) => updateItem(shop.id, item.id, 'containerPosition', e.target.value)}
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

                  {/* Row 3: CBM, Weight, Charges */}
                  <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">CBM/Carton</label>
                      <input
                        type="number"
                        min="0"
                        step="0.001"
                        value={item.cbmPerCarton}
                        onChange={(e) => updateItem(shop.id, item.id, 'cbmPerCarton', parseFloat(e.target.value) || 0)}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">KG/Carton</label>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={item.kgPerCarton}
                        onChange={(e) => updateItem(shop.id, item.id, 'kgPerCarton', parseFloat(e.target.value) || 0)}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Discount</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.discount}
                        onChange={(e) => updateItem(shop.id, item.id, 'discount', parseFloat(e.target.value) || 0)}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Freight & Packaging</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.freightAndPackaging}
                        onChange={(e) => updateItem(shop.id, item.id, 'freightAndPackaging', parseFloat(e.target.value) || 0)}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Deposit</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.deposit}
                        onChange={(e) => updateItem(shop.id, item.id, 'deposit', parseFloat(e.target.value) || 0)}
                        className="form-input"
                      />
                    </div>
                  </div>

                  {/* Calculated Values */}
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-4 bg-blue-50 p-3 rounded">
                    <div>
                      <div className="text-xs text-gray-500">Total Qty</div>
                      <div className="font-semibold">{getItemCalcs(item).totalQty}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Bill Amount</div>
                      <div className="font-semibold">{formatCurrency(getItemCalcs(item).billAmount)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Total Amount</div>
                      <div className="font-semibold">{formatCurrency(getItemCalcs(item).totalAmount)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Balance</div>
                      <div className="font-semibold">{formatCurrency(getItemCalcs(item).balanceAmount)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Total CBM</div>
                      <div className="font-semibold">{getItemCalcs(item).totalCBM.toFixed(3)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Total Weight</div>
                      <div className="font-semibold">{getItemCalcs(item).totalWeight.toFixed(1)} KG</div>
                    </div>
                  </div>
                </div>
              ))}

              <button
                onClick={() => addItem(shop.id)}
                className="btn btn-secondary w-full"
              >
                + Add Item
              </button>
            </div>
          </div>
        ))}

        <button
          onClick={addShop}
          className="btn btn-secondary w-full"
        >
          + Add Shop
        </button>
      </div>

      {/* Summary & Submit */}
      <div className="card mt-6 sticky bottom-20 md:bottom-4 bg-white/95 backdrop-blur">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="grid grid-cols-4 gap-6 text-center md:text-left">
            <div>
              <div className="text-sm text-gray-500">Total CBM</div>
              <div className="text-xl font-bold">{totals.totalCBM.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Total Weight</div>
              <div className="text-xl font-bold">{totals.totalWeight.toFixed(1)} KG</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Total Cartons</div>
              <div className="text-xl font-bold">{totals.totalCartons}</div>
            </div>
            <div>
              <div className="text-sm text-gray-500">Total Amount</div>
              <div className="text-xl font-bold">{formatCurrency(totals.totalAmount)}</div>
            </div>
          </div>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="btn btn-primary px-8"
          >
            {loading ? 'Creating...' : 'Create Planning Sheet'}
          </button>
        </div>
      </div>
    </div>
  )
}
