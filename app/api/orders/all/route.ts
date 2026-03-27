import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// GET /api/orders/all — for dashboard
export async function GET(req: NextRequest) {
  const { data, error } = await supabase
    .from('orders')
    .select(`
      *,
      order_items (
        item_name,
        quantity,
        price
      )
    `)
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ orders: data })
}
