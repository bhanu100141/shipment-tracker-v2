import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// POST scan a QR code
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { qrData, location, scannedBy } = body

    if (!qrData) {
      return NextResponse.json(
        { success: false, error: 'QR code data is required' },
        { status: 400 }
      )
    }

    if (!location || !['SOURCE', 'DESTINATION'].includes(location)) {
      return NextResponse.json(
        { success: false, error: 'Valid location (SOURCE or DESTINATION) is required' },
        { status: 400 }
      )
    }

    // Find the QR code
    const qrCode = await prisma.qRCode.findUnique({
      where: { qrData },
      include: {
        item: {
          include: {
            shop: {
              include: {
                planningSheet: true
              }
            }
          }
        }
      }
    })

    if (!qrCode) {
      return NextResponse.json(
        { success: false, error: 'QR code not found' },
        { status: 404 }
      )
    }

    // Update QR code status based on location
    const now = new Date()
    let newStatus = qrCode.status
    const updateData: {
      scannedBy?: string
      scannedAtSource?: Date
      scannedAtDestination?: Date
      status?: string
    } = {}

    if (location === 'SOURCE') {
      updateData.scannedAtSource = now
      updateData.scannedBy = scannedBy || null
      newStatus = 'LOADED'
    } else if (location === 'DESTINATION') {
      updateData.scannedAtDestination = now
      updateData.scannedBy = scannedBy || null
      newStatus = 'RECEIVED'
    }

    updateData.status = newStatus

    const updatedQRCode = await prisma.qRCode.update({
      where: { id: qrCode.id },
      data: updateData,
      include: {
        item: {
          include: {
            shop: {
              include: {
                planningSheet: true
              }
            }
          }
        }
      }
    })

    // If scanned at source, update item's loadedAt
    if (location === 'SOURCE' && !qrCode.item.loadedAt) {
      // Check if all QR codes for this item are loaded
      const itemQRCodes = await prisma.qRCode.findMany({
        where: { itemId: qrCode.itemId }
      })
      const allLoaded = itemQRCodes.every(qr => qr.status === 'LOADED' || qr.id === qrCode.id)

      if (allLoaded) {
        await prisma.item.update({
          where: { id: qrCode.itemId },
          data: { loadedAt: now }
        })
      }
    }

    // If scanned at destination, update item's receivedAt
    if (location === 'DESTINATION' && !qrCode.item.receivedAt) {
      // Check if all QR codes for this item are received
      const itemQRCodes = await prisma.qRCode.findMany({
        where: { itemId: qrCode.itemId }
      })
      const allReceived = itemQRCodes.every(qr => qr.status === 'RECEIVED' || qr.id === qrCode.id)

      if (allReceived) {
        await prisma.item.update({
          where: { id: qrCode.itemId },
          data: { receivedAt: now }
        })
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        qrCode: updatedQRCode,
        message: `QR code scanned successfully at ${location}`
      }
    })
  } catch (error) {
    console.error('Error scanning QR code:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to scan QR code' },
      { status: 500 }
    )
  }
}

// GET lookup QR code without updating status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const qrData = searchParams.get('qrData')

    if (!qrData) {
      return NextResponse.json(
        { success: false, error: 'QR code data is required' },
        { status: 400 }
      )
    }

    const qrCode = await prisma.qRCode.findUnique({
      where: { qrData },
      include: {
        item: {
          include: {
            shop: {
              include: {
                planningSheet: true
              }
            }
          }
        }
      }
    })

    if (!qrCode) {
      return NextResponse.json(
        { success: false, error: 'QR code not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: qrCode })
  } catch (error) {
    console.error('Error looking up QR code:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to lookup QR code' },
      { status: 500 }
    )
  }
}
