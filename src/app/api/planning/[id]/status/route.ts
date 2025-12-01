import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { status } = await request.json()
    const { id } = params

    // Validate status transition
    const validTransitions: Record<string, string[]> = {
      'DRAFT': ['LOADING'],
      'LOADING': ['LOADED', 'LOCKED']
    }

    // Get current status
    const current = await prisma.planningSheet.findUnique({
      where: { id },
      select: { status: true }
    })

    if (!current) {
      return NextResponse.json(
        { success: false, error: 'Planning sheet not found' },
        { status: 404 }
      )
    }

    // Check if transition is valid
    const allowedNextStatuses = validTransitions[current.status] || []
    if (!allowedNextStatuses.includes(status)) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Invalid status transition from ${current.status} to ${status}. Allowed transitions: ${allowedNextStatuses.join(', ')}`
        },
        { status: 400 }
      )
    }

    // Update status
    const updated = await prisma.planningSheet.update({
      where: { id },
      data: { status },
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating status:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    return NextResponse.json(
      { 
        success: false, 
        error: `Failed to update status: ${errorMessage}`,
        stack: process.env.NODE_ENV === 'development' ? (error as Error).stack : undefined
      },
      { status: 500 }
    )
  }
}
