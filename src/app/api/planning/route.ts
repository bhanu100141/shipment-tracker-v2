import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generatePlanNumber, calculateItemTotals, generateQRData } from '@/lib/utils'

// GET all planning sheets
export async function GET() {
  try {
    const planningSheets = await prisma.planningSheet.findMany({
      include: {
        shops: {
          include: {
            items: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json({ success: true, data: planningSheets })
  } catch (error) {
    console.error('Error fetching planning sheets:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch planning sheets' },
      { status: 500 }
    )
  }
}

// POST create new planning sheet
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { shops } = body

    if (!shops || !Array.isArray(shops) || shops.length === 0) {
      return NextResponse.json(
        { success: false, error: 'At least one shop is required' },
        { status: 400 }
      )
    }

    const planNumber = generatePlanNumber()

    // Calculate totals
    let totalCBM = 0
    let totalWeight = 0
    let totalAmount = 0
    let totalCartons = 0

    // Create planning sheet with shops and items
    const planningSheet = await prisma.planningSheet.create({
      data: {
        planNumber,
        status: 'DRAFT',
        shops: {
          create: shops.map((shop: { shopName: string; items: Array<{
            itemNumber: string
            itemDetail: string
            correctItemDetail?: string
            totalCartons: number
            qtyPerCarton: number
            unit: string
            pricePerUnit: number
            discount?: number
            freightAndPackaging?: number
            deposit?: number
            cbmPerCarton: number
            kgPerCarton: number
            containerNumber: string
            containerPosition?: string
          }> }) => {
            return {
              shopName: shop.shopName,
              items: {
                create: shop.items.map((item) => {
                  const calcs = calculateItemTotals({
                    totalCartons: item.totalCartons,
                    qtyPerCarton: item.qtyPerCarton,
                    pricePerUnit: item.pricePerUnit,
                    cbmPerCarton: item.cbmPerCarton,
                    kgPerCarton: item.kgPerCarton,
                    discount: item.discount,
                    freightAndPackaging: item.freightAndPackaging,
                    deposit: item.deposit
                  })

                  totalCBM += calcs.totalCBM
                  totalWeight += calcs.totalWeight
                  totalAmount += calcs.totalAmount
                  totalCartons += item.totalCartons

                  return {
                    itemNumber: item.itemNumber,
                    itemDetail: item.itemDetail,
                    correctItemDetail: item.correctItemDetail || null,
                    estimatedTotalCartons: item.totalCartons,
                    qtyPerCarton: item.qtyPerCarton,
                    estimatedTotalQty: calcs.totalQty,
                    unit: item.unit,
                    pricePerUnit: item.pricePerUnit,
                    estimatedBillAmount: calcs.billAmount,
                    discount: item.discount || 0,
                    freightAndPackaging: item.freightAndPackaging || 0,
                    estimatedTotalAmount: calcs.totalAmount,
                    deposit: item.deposit || 0,
                    estimatedBalanceAmount: calcs.balanceAmount,
                    cbmPerCarton: item.cbmPerCarton,
                    estimatedTotalCBM: calcs.totalCBM,
                    kgPerCarton: item.kgPerCarton,
                    estimatedTotalWeight: calcs.totalWeight,
                    containerNumber: item.containerNumber,
                    containerPosition: item.containerPosition || null
                  }
                })
              }
            }
          })
        },
        totalCBM,
        totalWeight,
        totalAmount,
        totalCartons
      },
      include: {
        shops: {
          include: {
            items: true
          }
        }
      }
    })

    // Generate QR codes for all items
    const qrCodesToCreate: Array<{
      itemId: string
      qrData: string
      cartonNumber: number
      totalCartons: number
    }> = []

    for (const shop of planningSheet.shops) {
      for (const item of shop.items) {
        for (let i = 1; i <= item.estimatedTotalCartons; i++) {
          const qrData = generateQRData(
            planNumber,
            shop.shopName,
            item.itemNumber,
            i,
            item.estimatedTotalCartons
          )
          qrCodesToCreate.push({
            itemId: item.id,
            qrData,
            cartonNumber: i,
            totalCartons: item.estimatedTotalCartons
          })
        }
      }
    }

    if (qrCodesToCreate.length > 0) {
      await prisma.qRCode.createMany({
        data: qrCodesToCreate
      })
    }

    // Fetch the complete planning sheet with QR codes
    const completePlanningSheet = await prisma.planningSheet.findUnique({
      where: { id: planningSheet.id },
      include: {
        shops: {
          include: {
            items: {
              include: {
                qrCodes: true
              }
            }
          }
        }
      }
    })

    return NextResponse.json({ success: true, data: completePlanningSheet })
  } catch (error) {
    console.error('Error creating planning sheet:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create planning sheet' },
      { status: 500 }
    )
  }
}
