import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { fetchSquareCatalog, squareCategoryNames } from "@/lib/square-catalog";

type SkippedSale = {
  order_id: string;
  line_item_id?: string;
  item_name?: string;
  variation_name?: string;
  reason: string;
};

type SquareMoney = { amount?: number; currency?: string };
type SquareLineItem = {
  uid?: string;
  name?: string;
  variation_name?: string;
  catalog_object_id?: string;
  quantity?: string;
  base_price_money?: SquareMoney;
  gross_sales_money?: SquareMoney;
  total_money?: SquareMoney;
  total_tax_money?: SquareMoney;
};
type SquareOrder = {
  id: string;
  created_at?: string;
  state?: string;
  total_money?: SquareMoney;
  total_tax_money?: SquareMoney;
  line_items?: SquareLineItem[];
};

function orderDiagnostics(
  orders: SquareOrder[],
  catalog?: Awaited<ReturnType<typeof fetchSquareCatalog>>,
) {
  const money = (value?: SquareMoney) =>
    value && { amount: value.amount, currency: value.currency };
  return orders.map((order) => ({
    id: order.id,
    created_at: order.created_at,
    state: order.state,
    total_money: money(order.total_money),
    total_tax_money: money(order.total_tax_money),
    line_items: order.line_items?.map((item) => ({
      uid: item.uid,
      name: item.name,
      variation_name: item.variation_name,
      catalog_object_id: item.catalog_object_id,
      category_names: catalog && item.catalog_object_id
        ? squareCategoryNames(catalog, item.catalog_object_id)
        : null,
      quantity: item.quantity,
      base_price_money: money(item.base_price_money),
      gross_sales_money: money(item.gross_sales_money),
      total_money: money(item.total_money),
    })),
  }));
}

export async function POST(request: Request) {
  const { event, start_date, end_date, organizer_email } = await request.json();

  const accessToken = process.env.SQUARE_ACCESS_TOKEN;
  const locationId = process.env.SQUARE_LOCATION_ID;
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

  if (!accessToken || !locationId) {
    return NextResponse.json({ error: "Square not configured" }, { status: 500 });
  }

  if (!start_date || !end_date) {
    return NextResponse.json({ error: "start_date and end_date are required" }, { status: 400 });
  }
  if (typeof event !== "string" || !event.trim()) {
    return NextResponse.json({ error: "event is required to match brands" }, { status: 400 });
  }
  if (typeof organizer_email !== "string" || !organizer_email.trim()) {
    return NextResponse.json({ error: "organizer_email is required to match brands" }, { status: 400 });
  }
  const startAt = new Date(start_date).toISOString();
  const endAt = new Date(end_date + "T23:59:59").toISOString();

  const ordersResponse = await fetch("https://connect.squareup.com/v2/orders/search", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "Square-Version": "2024-01-18",
    },
    body: JSON.stringify({
      location_ids: [locationId],
      query: {
        filter: {
          date_time_filter: { created_at: { start_at: startAt, end_at: endAt } },
          state_filter: { states: ["COMPLETED"] },
        },
      },
    }),
  });

  const ordersData = await ordersResponse.json();
  if (!ordersResponse.ok) {
    return NextResponse.json({ error: ordersData.errors?.[0]?.detail || "Square error" }, { status: 400 });
  }

  const orders: SquareOrder[] = ordersData.orders || [];
  let squareOrders = orderDiagnostics(orders);
  if (!orders.length) {
    return NextResponse.json({ success: true, message: "No orders found", count: 0, orders_processed: 0, sales_inserted: 0, skipped: [], orders: squareOrders });
  }

  // Fetch refunds for the date range so we can skip refunded items
  const refundsResponse = await fetch("https://connect.squareup.com/v2/refunds?" + new URLSearchParams({
    begin_time: startAt,
    end_time: endAt,
    location_id: locationId,
  }), {
