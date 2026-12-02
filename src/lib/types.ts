export type LinkType = 'Google Review' | 'WhatsApp' | 'UPI' | 'Instagram' | 'Custom'

export type CardStatus = 'available' | 'assigned' | 'activated'

export interface Card {
  id: string
  card_id: string
  user_id: string | null
  owner_email: string | null
  is_activated: boolean
  status: CardStatus
  link_type: LinkType
  target_url: string | null
  order_id: string | null
  created_at: string
  updated_at: string
}

export interface Order {
  id: string
  customer_name: string
  customer_phone: string
  customer_email: string
  customer_address: string
  customer_city: string
  customer_state: string
  customer_pincode: string
  quantity: number
  total_amount: number
  utr_number: string | null
  payment_status: 'pending_approval' | 'approved' | 'rejected'
  assigned_card_ids: string[] | null
  created_at: string
  updated_at: string
}

export interface Product {
  id: string
  name: string
  description: string
  price: number
  image_url: string
  category: 'Google Review Card' | 'Digital Business Card' | 'QR Standee'
}

export interface UserProfile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
}