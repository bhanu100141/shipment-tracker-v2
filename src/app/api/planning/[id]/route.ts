import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET single planning sheet by ID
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
                qrCodes: true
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

    return NextResponse.json({ success: true, data: planningSheet })
  } catch (error) {
    console.error('Error fetching planning sheet:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch planning sheet' },
      { status: 500 }
    )
  }
}

// PATCH update planning sheet status
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status } = body

    const validStatuses = ['DRAFT', 'LOADING', 'LOCKED', 'IN_TRANSIT', 'DELIVERED']
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid status' },
        { status: 400 }
      )
    }

    const planningSheet = await prisma.planningSheet.update({
      where: { id },
      data: { status },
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

    return NextResponse.json({ success: true, data: planningSheet })
  } catch (error) {
    console.error('Error updating planning sheet:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update planning sheet' },
      { status: 500 }
    )
  }
}

// DELETE planning sheet
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    await prisma.planningSheet.delete({
      where: { id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting planning sheet:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete planning sheet' },
      { status: 500 }
    )
  }
}
