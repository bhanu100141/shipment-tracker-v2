import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import * as XLSX from 'xlsx'

// GET export planning sheet as Excel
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
            items: true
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

    // Prepare Excel data matching the user's format
    const excelData: Array<Record<string, string | number>> = []

    for (const shop of planningSheet.shops) {
      for (const item of shop.items) {
        // Use actual values if available, otherwise use estimated
        const totalCartons = item.actualTotalCartons ?? item.estimatedTotalCartons
        const totalQty = item.actualTotalQty ?? item.estimatedTotalQty
        const billAmount = item.actualBillAmount ?? item.estimatedBillAmount
        const totalAmount = item.actualTotalAmount ?? item.estimatedTotalAmount
        const balanceAmount = item.actualBalanceAmount ?? item.estimatedBalanceAmount
        const totalCBM = item.actualTotalCBM ?? item.estimatedTotalCBM
        const totalWeight = item.actualTotalWeight ?? item.estimatedTotalWeight

        excelData.push({
          'Shop Number': shop.shopName,
          'Item Number': item.itemNumber,
          'Item Detail': item.itemDetail,
          'Correct Item Detail': item.correctItemDetail || '',
          'Total Carton': totalCartons,
          'Qty Per Carton': item.qtyPerCarton,
          'Total Qty.': totalQty,
          'Unit': item.unit,
          'Price': item.pricePerUnit,
          'Bill Amount': billAmount,
          'Discount': item.discount,
          'Freight and Wooden Packaging': item.freightAndPackaging,
          'Total Amount': totalAmount,
          'Deposit': item.deposit,
          'Balance Amount': balanceAmount,
          'CBM per Carton': item.cbmPerCarton,
          'Total CBM': totalCBM,
          'KG per Carton': item.kgPerCarton,
          'Total Weight in KG': totalWeight,
          'CONTAINER NO.': item.containerNumber,
          'Position': item.containerPosition || ''
        })
      }
    }

    // Add totals row
    excelData.push({
      'Shop Number': 'TOTAL',
      'Item Number': '',
      'Item Detail': '',
      'Correct Item Detail': '',
      'Total Carton': planningSheet.totalCartons,
      'Qty Per Carton': '',
      'Total Qty.': '',
      'Unit': '',
      'Price': '',
      'Bill Amount': '',
      'Discount': '',
      'Freight and Wooden Packaging': '',
      'Total Amount': planningSheet.totalAmount,
      'Deposit': '',
      'Balance Amount': '',
      'CBM per Carton': '',
      'Total CBM': planningSheet.totalCBM,
      'KG per Carton': '',
      'Total Weight in KG': planningSheet.totalWeight,
      'CONTAINER NO.': '',
      'Position': ''
    })

    // Create workbook and worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Planning Sheet')

    // Set column widths
    const colWidths = [
      { wch: 12 }, // Shop Number
      { wch: 15 }, // Item Number
      { wch: 30 }, // Item Detail
      { wch: 20 }, // Correct Item Detail
      { wch: 12 }, // Total Carton
      { wch: 14 }, // Qty Per Carton
      { wch: 10 }, // Total Qty.
      { wch: 6 },  // Unit
      { wch: 10 }, // Price
      { wch: 12 }, // Bill Amount
      { wch: 10 }, // Discount
      { wch: 25 }, // Freight and Wooden Packaging
      { wch: 12 }, // Total Amount
      { wch: 10 }, // Deposit
      { wch: 14 }, // Balance Amount
      { wch: 14 }, // CBM per Carton
      { wch: 10 }, // Total CBM
      { wch: 14 }, // KG per Carton
      { wch: 18 }, // Total Weight in KG
      { wch: 14 }, // CONTAINER NO.
      { wch: 10 }  // Position
    ]
    worksheet['!cols'] = colWidths

    // Generate buffer
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })

    // Return as downloadable file
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${planningSheet.planNumber}.xlsx"`
      }
    })
  } catch (error) {
    console.error('Error exporting planning sheet:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to export planning sheet' },
      { status: 500 }
    )
  }
}
