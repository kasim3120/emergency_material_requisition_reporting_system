const API = import.meta.env.VITE_API_URL ?? "http://192.168.20.22:8003";

export interface MaterialOrder {
  id: number;
  material_id: number | null;
  material_no: string;
  description: string;
  quantity: number;
  unit: string;
  requester: string;
  department: string;
  warehouse_staff: string;
  status: "pending" | "reported";
  note: string;
  created_at: string;
  reported_at: string | null;
}

export interface Material {
  id: number;
  material_no: string;
  description: string;
  quantity: number;
  unit: string;
  requester: string;
  department: string;
  warehouse_staff: string;
  note: string;
  created_at: string;
}

export interface MaterialOrderCreate {
  material_no: string;
  description?: string;
  quantity?: number;
  unit?: string;
  requester?: string;
  department?: string;
  warehouse_staff?: string;
  note?: string;
}

export interface MaterialOrderUpdate {
  material_no?: string;
  description?: string;
  quantity?: number;
  unit?: string;
  requester?: string;
  department?: string;
  warehouse_staff?: string;
  note?: string;
}

// ---------- material orders ----------
export async function fetchOrders(): Promise<MaterialOrder[]> {
  const res = await fetch(`${API}/api/material-orders/`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function createOrder(
  data: MaterialOrderCreate,
): Promise<MaterialOrder> {
  const res = await fetch(`${API}/api/material-orders/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.detail ?? `HTTP ${res.status}`);
  return body;
}

export async function updateOrderStatus(
  orderId: number,
  status: "pending" | "reported",
): Promise<MaterialOrder> {
  const res = await fetch(`${API}/api/material-orders/${orderId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.detail ?? `HTTP ${res.status}`);
  return body;
}

export async function updateOrder(
  orderId: number,
  data: MaterialOrderUpdate,
): Promise<MaterialOrder> {
  const res = await fetch(`${API}/api/material-orders/${orderId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.detail ?? `HTTP ${res.status}`);
  return body;
}

export async function deleteOrder(orderId: number): Promise<void> {
  const res = await fetch(`${API}/api/material-orders/${orderId}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const body = await res.json();
    throw new Error(body.detail ?? `HTTP ${res.status}`);
  }
}
