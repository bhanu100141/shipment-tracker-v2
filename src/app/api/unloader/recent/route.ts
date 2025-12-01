import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    // Get the 20 most recently scanned shipments
    const recentScans = await prisma.qRCode.findMany({
      where: {
        status: 'RECEIVED',
        scannedAtDestination: {
          not: null
        }
      },
      orderBy: {
        scannedAtDestination: 'desc'
      },
      take: 20,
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
    });

    return NextResponse.json({
      success: true,
      data: recentScans
    });
  } catch (error) {
    console.error('Error fetching recent scans:', error);
    return NextResponse.json(
      { error: 'Failed to fetch recent scans' },
      { status: 500 }
    );
  }
}

export async function POST() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}
