import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { qrData } = await request.json();
    
    if (!qrData) {
      return NextResponse.json(
        { error: 'QR code data is required' },
        { status: 400 }
      );
    }

    // Find the QR code and related item data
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
    });

    if (!qrCode) {
      return NextResponse.json(
        { error: 'Invalid QR code' },
        { status: 404 }
      );
    }

    // Update the QR code status to RECEIVED
    const updatedQrCode = await prisma.qRCode.update({
      where: { id: qrCode.id },
      data: {
        status: 'RECEIVED',
        scannedAtDestination: new Date(),
        scannedBy: 'unloader' // In a real app, get the actual user from the session
      },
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
      data: updatedQrCode
    });
  } catch (error) {
    console.error('Error scanning QR code:', error);
    return NextResponse.json(
      { error: 'Failed to process QR code' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}
