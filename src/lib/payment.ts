// ===========================
// Payment Integration (Stripe & Razorpay)
// ===========================

import Stripe from 'stripe';
import Razorpay from 'razorpay';
import { prisma } from '@/lib/prisma';

// Stripe initialization
export const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2026-11-18.endive',
    })
  : null;

// Razorpay initialization
export const razorpay = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
  : null;

// ===========================
// Stripe Functions
// ===========================

export interface CreateStripePaymentIntentParams {
  amount: number; // in paise/cents
  currency: string;
  orderId: string;
  customerEmail: string;
  customerName: string;
  metadata?: Record<string, string>;
}

export async function createStripePaymentIntent(params: CreateStripePaymentIntentParams) {
  if (!stripe) {
    throw new Error('Stripe not configured');
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount: params.amount,
    currency: params.currency,
    automatic_payment_methods: {
      enabled: true,
    },
    metadata: {
      orderId: params.orderId,
      ...params.metadata,
    },
    receipt_email: params.customerEmail,
  });

  return paymentIntent;
}

export async function createStripeCustomer(email: string, name: string) {
  if (!stripe) {
    throw new Error('Stripe not configured');
  }

  const customer = await stripe.customers.create({
    email,
    name,
  });

  return customer;
}

// ===========================
// Razorpay Functions
// ===========================

export interface CreateRazorpayOrderParams {
  amount: number; // in paise
  currency: string;
  orderId: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  notes?: Record<string, string>;
}

export async function createRazorpayOrder(params: CreateRazorpayOrderParams) {
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }

  const order = await razorpay.orders.create({
    amount: params.amount,
    currency: params.currency,
    receipt: params.orderId,
    notes: {
      orderId: params.orderId,
      customerEmail: params.customerEmail,
      customerName: params.customerName,
      ...params.notes,
    },
  });

  return order;
}

export async function verifyRazorpayPayment(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
) {
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }

  const crypto = await import('crypto');
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  return expectedSignature === razorpaySignature;
}

// ===========================
// Payment Record Helpers
// ===========================

export async function createPaymentRecord(
  orderId: string,
  provider: 'stripe' | 'razorpay',
  providerPaymentId: string,
  amount: number,
  currency: string,
  status: 'pending' | 'completed' | 'failed' | 'refunded'
) {
  // Store payment record in database
  // This would require a Payment model in Prisma schema
  // For now, we'll store in order metadata or a separate table
  return { orderId, provider, providerPaymentId, amount, currency, status };
}

export async function updatePaymentStatus(
  providerPaymentId: string,
  status: 'completed' | 'failed' | 'refunded'
) {
  // Update payment status in database
  return { providerPaymentId, status };
}