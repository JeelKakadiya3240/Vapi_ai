import { NextRequest, NextResponse } from 'next/server'
import { supabase, generateOrderId } from '@/lib/supabase'

// This is the ONLY endpoint VAPI calls
// It handles the place_order tool when customer confirms

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // VAPI sends tool call in this format
    const toolCall = body.message?.toolCallList?.[0] || body.message?.toolCalls?.[0]


    if (!toolCall) {
      return NextResponse.json({ error: 'No tool call found' }, { status: 400 })
    }

    const functionName = toolCall.function.name
    const rawArgs = toolCall.function.arguments
    const args = typeof rawArgs === 'string' ? JSON.parse(rawArgs) : rawArgs


    // Route to correct handler
    if (functionName === 'place_order') {
      return await handlePlaceOrder(args, toolCall.id)
    }

    if (functionName === 'get_menu') {
      return await handleGetMenu(toolCall.id)
    }

    return NextResponse.json({ error: 'Unknown tool' }, { status: 400 })

  } catch (err) {
    console.error('[VAPI Tool Error]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// ─── Place Order ────────────────────────────────────────────────────────────

async function handlePlaceOrder(args: any, toolCallId: string) {
  const { customer_name, customer_phone, items, total_amount, notes } = args

  // Generate unique order ID
  const orderId = generateOrderId()

  // 1. Create order in Supabase
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      order_id: orderId,
      customer_name,
      customer_phone,
      total_amount,
      status: 'pending',
      notes: notes || null,
    })
    .select()
    .single()

  if (orderError || !order) {
    console.error('[Order Error]', orderError)
    return vapiResponse(toolCallId, 
      "I'm sorry, there was an issue placing your order. Please try again."
    )
  }

  // 2. Save order items
  const orderItems = items.map((item: any) => ({
    order_id: order.id,
    item_name: item.name,
    quantity: item.quantity,
    price: item.price,
  }))

  const { error: itemsError } = await supabase
    .from('order_items')
    .insert(orderItems)

  if (itemsError) {
    console.error('[Order Items Error]', itemsError)
  }

  // 3. Return confirmation to VAPI — it will speak this to the customer
  const itemsSummary = items
    .map((i: any) => `${i.quantity}x ${i.name}`)
    .join(', ')

  return vapiResponse(
    toolCallId,
    `Your order has been confirmed! Order ID is ${orderId}. ` +
    `You ordered ${itemsSummary}. ` +
    `Total is $${total_amount.toFixed(2)}. ` +
    `Your order will be ready for pickup in approximately 20 to 25 minutes. ` +
    `Thank you for choosing Jeel Restaurant, ${customer_name}! Have a great day.`
  )
}

// ─── Get Menu ───────────────────────────────────────────────────────────────

async function handleGetMenu(toolCallId: string) {
  const { data: items, error } = await supabase
    .from('menu_items')
    .select('name, description, price, category, spice_level')
    .eq('is_available', true)
    .order('category')

  if (error || !items) {
    return vapiResponse(toolCallId, 'Sorry, I could not fetch the menu right now.')
  }

  const grouped = items.reduce((acc: any, item) => {
    if (!acc[item.category]) acc[item.category] = []
    acc[item.category].push(`${item.name} at $${item.price}`)
    return acc
  }, {})

  const menuText = Object.entries(grouped)
    .map(([cat, dishes]: any) => `${cat}: ${dishes.join(', ')}`)
    .join('. ')

  return vapiResponse(toolCallId, `Here is our menu. ${menuText}.`)
}

// ─── Helper: Format response for VAPI ───────────────────────────────────────

function vapiResponse(toolCallId: string, result: string) {
  return NextResponse.json({
    results: [{
      toolCallId,
      result,
    }]
  })
}
