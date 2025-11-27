import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET all QR codes for a planning sheet
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const planningSheet = await prisma.planningSheet.findUnique({
      where: { id },
      include: {
        shops: {
          include: {
            items: {
              include: {
                qrCodes: {
                  orderBy: {
                    cartonNumber: 'asc'
                  }
                }
              }
            }
          }
        }
      }
    })

    if (!planningSheet) {
      return NextResponse.json(
        { success: false, error: 'Planning sheet not found' },
        { status: 404 }
      )
    }

    // Flatten QR codes with item and shop info for easy access
    const qrCodesWithInfo = planningSheet.shops.flatMap(shop =>
      shop.items.flatMap(item =>
        item.qrCodes.map(qr => ({
          ...qr,
          shopName: shop.shopName,
          itemNumber: item.itemNumber,
          itemDetail: item.itemDetail,
          containerNumber: item.containerNumber,
          containerPosition: item.containerPosition
        }))
      )
    )

    return NextResponse.json({
      success: true,
      data: {
        planNumber: planningSheet.planNumber,
        qrCodes: qrCodesWithInfo
      }
    })
  } catch (error) {
    console.error('Error fetching QR codes:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch QR codes' },
      { status: 500 }
    )
  }
}
