import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { calculateItemTotals } from '@/lib/utils'


interface UpdatedItem {
  id?: string;
  itemNumber?: string;
  itemDetail?: string;
  unit?: string;
  containerNumber?: string;
  containerPosition?: string | null;
  // Add other fields that might be updated
  [key: string]: any; // Allow any other fields
}

interface UpdatedShop {
  id?: string;
  shopName: string;
  items: UpdatedItem[];
}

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

// PUT update planning sheet with shops and items
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  console.log('PUT /api/planning/[id] - Starting update...');
  
  try {
    const { id } = await params;
    console.log('Processing update for planning sheet ID:', id);

    // Log request headers for debugging
    console.log('Request headers:', Object.fromEntries(request.headers.entries()));

    // Read and parse the request body once
    let requestBody;
    try {
      requestBody = await request.json();
      console.log('Request body received:', JSON.stringify(requestBody, null, 2));
    } catch (parseError) {
      console.error('Error parsing request body:', parseError);
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid JSON in request body',
          details: parseError instanceof Error ? parseError.message : 'Unknown error'
        },
        { status: 400 }
      );
    }
    
    // Validate request body structure
    if (!requestBody || typeof requestBody !== 'object' || !('shops' in requestBody)) {
      const error = 'Request body must be a valid JSON object with shops array';
      console.error('Validation error:', error);
      return NextResponse.json(
        { success: false, error },
        { status: 400 }
      );
    }

    const { shops: updatedShops, status: newStatus } = requestBody as {
      shops: UpdatedShop[];
      status?: string;
    };

    if (!Array.isArray(updatedShops) || updatedShops.length === 0) {
      const error = 'At least one shop with items is required';
      console.error('Validation error:', error);
      return NextResponse.json(
        { success: false, error },
        { status: 400 }
      );
    }

    console.log(`Processing ${updatedShops.length} shops...`);

    // Get the current planning sheet with its relations
    const currentSheet = await prisma.planningSheet.findUnique({
      where: { id },
      include: {
        shops: {
          include: {
            items: true
          }
        }
      }
    });
    
    // Log the request data for debugging
    console.log('Request data:', {
      updatedShops,
      newStatus,
      currentSheetShops: currentSheet?.shops.map(s => ({
        id: s.id,
        shopName: s.shopName,
        items: s.items.map(i => ({
          id: i.id,
          itemNumber: i.itemNumber,
          containerNumber: i.containerNumber,
          containerPosition: i.containerPosition
        }))
      }))
    });

    if (!currentSheet) {
      console.error('Planning sheet not found:', id);
      return NextResponse.json(
        { success: false, error: 'Planning sheet not found' },
        { status: 404 }
      );
    }

    // Check if status allows editing
    const canEdit = ['DRAFT', 'LOADING'].includes(currentSheet.status);
    if (!canEdit) {
      const error = `Cannot edit - Planning sheet is in ${currentSheet.status} status`;
      console.error('Edit not allowed:', error);
      return NextResponse.json(
        { success: false, error },
        { status: 403 }
      );
    }

    // Start a transaction for all database operations
    return await prisma.$transaction(async (prisma) => {
      try {
        console.log('Updating planning sheet with restricted fields...');
        
        const planningSheet = await prisma.planningSheet.update({
          where: { id },
          data: {
            status: newStatus || currentSheet.status,
            updatedAt: new Date(),
            shops: {
              update: currentSheet.shops
                .map((shop) => {
                  // If shop has an ID, try to find it in updatedShops by ID
                  // Otherwise, try to match by shopName as a fallback
                  let updatedShop: UpdatedShop | undefined;
                  
                  if (shop.id) {
                    updatedShop = updatedShops.find(s => s.id === shop.id);
                  }
                  
                  // If not found by ID, try to find by shopName
                  if (!updatedShop && shop.shopName) {
                    updatedShop = updatedShops.find(s => s.shopName === shop.shopName);
                  }
                  
                  if (!updatedShop) return null;

                  const itemUpdates = shop.items
                    .map((item) => {
                      // Prefer matching by id (sent from the edit form),
                      // fall back to itemNumber for backward compatibility
                      const updatedItem = updatedShop.items.find(i =>
                        (i.id && i.id === item.id) ||
                        (!i.id && i.itemNumber === item.itemNumber)
                      );

                      if (!updatedItem) return null;

                      // Update only the allowed fields
                      return {
                        where: { id: item.id },
                        data: {
                          unit: updatedItem.unit ?? item.unit,
                          containerNumber: updatedItem.containerNumber ?? item.containerNumber,
                          containerPosition: updatedItem.containerPosition ?? item.containerPosition,
                          // also persist textual corrections when provided
                          itemDetail: updatedItem.itemDetail ?? item.itemDetail,
                          itemNumber: updatedItem.itemNumber ?? item.itemNumber,
                        }
                      };
                    })
                    .filter((item): item is NonNullable<typeof item> => item !== null);

                  return {
                    where: { id: shop.id },
                    data: {
                      items: {
                        update: itemUpdates
                      }
                    }
                  };
                })
                .filter((shop): shop is NonNullable<typeof shop> => shop !== null)
            }
          },
          include: {
            shops: {
              include: {
                items: true
              }
            }
          }
        });

        console.log('Successfully updated planning sheet');
        return NextResponse.json({ 
          success: true, 
          data: planningSheet 
        });

      } catch (error) {
        console.error('Error in transaction:', error);
        throw error; // This will trigger transaction rollback
      }
    });
  } catch (error) {
    console.error('Error in PUT /api/planning/[id]:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to update planning sheet',
        details: process.env.NODE_ENV === 'development' 
          ? (error instanceof Error ? error.message : 'Unknown error')
          : undefined,
        stack: process.env.NODE_ENV === 'development' && error instanceof Error 
          ? error.stack 
          : undefined
      },
      { status: 500 }
    );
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
