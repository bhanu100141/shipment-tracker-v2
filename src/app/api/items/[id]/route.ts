import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { calculateItemTotals, generateQRData } from '@/lib/utils'

// GET single item
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const item = await prisma.item.findUnique({
      where: { id },
      include: {
        shop: {
          include: {
            planningSheet: true
          }
        },
        qrCodes: {
          orderBy: {
            cartonNumber: 'asc'
          }
        }
      }
    })

    if (!item) {
      return NextResponse.json(
        { success: false, error: 'Item not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: item })
  } catch (error) {
    console.error('Error fetching item:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch item' },
      { status: 500 }
    )
  }
}

// PATCH update item (for warehouse updates)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { actualTotalCartons, containerPosition } = body

    const item = await prisma.item.findUnique({
      where: { id },
      include: {
        shop: {
          include: {
            planningSheet: true
          }
        },
        qrCodes: true
      }
    })

    if (!item) {
      return NextResponse.json(
        { success: false, error: 'Item not found' },
        { status: 404 }
      )
    }

    // Check if planning sheet is locked
    if (item.shop.planningSheet.status === 'LOCKED' ||
        item.shop.planningSheet.status === 'IN_TRANSIT' ||
        item.shop.planningSheet.status === 'DELIVERED') {
      return NextResponse.json(
        { success: false, error: 'Cannot update item - planning sheet is locked' },
        { status: 400 }
      )
    }

    // Calculate actual values if carton count changed
    const updateData: {
      containerPosition?: string
      actualTotalCartons?: number
      actualTotalQty?: number
      actualBillAmount?: number
      actualTotalAmount?: number
      actualBalanceAmount?: number
      actualTotalCBM?: number
      actualTotalWeight?: number
    } = {}

    if (containerPosition) {
      updateData.containerPosition = containerPosition
    }

    if (actualTotalCartons !== undefined && actualTotalCartons !== item.estimatedTotalCartons) {
      const calcs = calculateItemTotals({
        totalCartons: actualTotalCartons,
        qtyPerCarton: item.qtyPerCarton,
        pricePerUnit: item.pricePerUnit,
        cbmPerCarton: item.cbmPerCarton,
        kgPerCarton: item.kgPerCarton,
        discount: item.discount,
        freightAndPackaging: item.freightAndPackaging,
        deposit: item.deposit
      })

      updateData.actualTotalCartons = actualTotalCartons
      updateData.actualTotalQty = calcs.totalQty
      updateData.actualBillAmount = calcs.billAmount
      updateData.actualTotalAmount = calcs.totalAmount
      updateData.actualBalanceAmount = calcs.balanceAmount
      updateData.actualTotalCBM = calcs.totalCBM
      updateData.actualTotalWeight = calcs.totalWeight

      // Handle QR codes: delete existing and create new ones
      const existingQRCount = item.qrCodes.length

      if (actualTotalCartons !== existingQRCount) {
        // Delete all existing QR codes for this item
        await prisma.qRCode.deleteMany({
          where: { itemId: id }
        })

        // Create new QR codes
        const newQRCodes: Array<{
          itemId: string
          qrData: string
          cartonNumber: number
          totalCartons: number
        }> = []

        for (let i = 1; i <= actualTotalCartons; i++) {
          const qrData = generateQRData(
            item.shop.planningSheet.planNumber,
            item.shop.shopName,
            item.itemNumber,
            i,
            actualTotalCartons
          )
          newQRCodes.push({
            itemId: id,
            qrData,
            cartonNumber: i,
            totalCartons: actualTotalCartons
          })
        }

        if (newQRCodes.length > 0) {
          await prisma.qRCode.createMany({
            data: newQRCodes
          })
        }
      }
    }

    // Update item
    const updatedItem = await prisma.item.update({
      where: { id },
      data: updateData,
      include: {
        shop: {
          include: {
            planningSheet: true
          }
        },
        qrCodes: {
          orderBy: {
            cartonNumber: 'asc'
          }
        }
      }
    })

    // Recalculate planning sheet totals
    const allItems = await prisma.item.findMany({
      where: {
        shop: {
          planningSheetId: item.shop.planningSheetId
        }
      }
    })

    let totalCBM = 0
    let totalWeight = 0
    let totalAmount = 0
    let totalCartons = 0

    for (const i of allItems) {
      totalCBM += i.actualTotalCBM ?? i.estimatedTotalCBM
      totalWeight += i.actualTotalWeight ?? i.estimatedTotalWeight
      totalAmount += i.actualTotalAmount ?? i.estimatedTotalAmount
      totalCartons += i.actualTotalCartons ?? i.estimatedTotalCartons
    }

    await prisma.planningSheet.update({
      where: { id: item.shop.planningSheetId },
      data: { totalCBM, totalWeight, totalAmount, totalCartons }
    })

    return NextResponse.json({ success: true, data: updatedItem })
  } catch (error) {
    console.error('Error updating item:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update item' },
      { status: 500 }
    )
  }
}
