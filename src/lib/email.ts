// ===========================
// Email Service (SendGrid & Nodemailer)
// ===========================

import sgMail from '@sendgrid/mail';
import nodemailer from 'nodemailer';

// SendGrid initialization
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

// Nodemailer transporter (fallback for SMTP)
const createTransporter = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

// ===========================
// Email Types
// ===========================

export interface EmailParams {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
}

export interface ResetPasswordEmailParams {
  email: string;
  resetUrl: string;
  userName: string;
}

export interface OrderConfirmationEmailParams {
  email: string;
  orderNo: string;
  customerName: string;
  orderDate: string;
  returnDate: string;
  items: Array<{
    name: string;
    qty: number;
    price: number;
  }>;
  grandTotal: number;
  advancePaid: number;
  balanceDue: number;
}

export interface OrderStatusUpdateEmailParams {
  email: string;
  orderNo: string;
  customerName: string;
  oldStatus: string;
  newStatus: string;
}

export interface PasswordResetEmailParams {
  email?: string;
  resetUrl: string;
  userName: string;
}

// ===========================
// Email Templates
// ===========================

function getBaseTemplate(content: string, title: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f4ea;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #c2410c 0%, #d97706 100%); padding: 30px 20px; text-align: center;">
        <div style="width: 50px; height: 50px; border-radius: 10px; background: rgba(255,255,255,0.2); display: inline-flex; align-items: center; justify-content: center; margin-bottom: 16px;">
          <span style="color: white; font-family: 'Fraunces', Georgia, serif; font-weight: 700; font-size: 22px;">JJ</span>
        </div>
        <h1 style="color: white; font-family: 'Fraunces', Georgia, serif; font-weight: 700; font-size: 24px; margin: 0;">Jay Jalaram Rentals</h1>
      </div>
      
      <!-- Content -->
      <div style="padding: 30px 24px;">
        ${content}
      </div>
      
      <!-- Footer -->
      <div style="background: #f8f4ea; padding: 20px; text-align: center; border-top: 1px solid #e7e5e4;">
        <p style="color: #6b7280; font-size: 12px; margin: 0;">
          © ${new Date().getFullYear()} Jay Jalaram Rentals. All rights reserved.
        </p>
        <p style="color: #6b7280; font-size: 11px; margin: 8px 0 0;">
          Ahmedabad, Gujarat, India
        </p>
      </div>
    </div>
  </div>
</body>
</html>
`;
}

// ===========================
// Email Templates
// ===========================

export function getResetPasswordEmail(params: {
  resetUrl: string;
  userName: string;
}): string {
  const content = `
    <h2 style="color: #1c1917; font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 24px; margin: 0 0 16px;">Reset Your Password</h2>
    <p style="color: #57534E; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
      Hi ${params.userName},<br><br>
      You requested a password reset for your Jay Jalaram Rentals account. Click the button below to create a new password:
    </p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${params.resetUrl}" style="display: inline-block; background: #c2410c; color: white; padding: 14px 28px; border-radius: 8px; font-weight: 600; font-size: 16px; text-decoration: none; font-family: 'Plus Jakarta Sans', sans-serif;">
        Reset Password
      </a>
    </div>
    <p style="color: #9ca3af; font-size: 14px; line-height: 1.6; margin: 24px 0 0;">
      This link will expire in 1 hour. If you didn't request this, please ignore this email.
    </p>
  `;
  return getBaseTemplate(content, 'Reset Your Password');
}

export function getOrderConfirmationEmail(params: OrderConfirmationEmailParams): string {
  const itemsHtml = params.items.map(item => `
    <tr style="border-bottom: 1px solid #e7e5e4;">
      <td style="padding: 12px 8px; color: #1c1917;">${item.name}</td>
      <td style="padding: 12px 8px; text-align: center; color: #57534E;">${item.qty}</td>
      <td style="padding: 12px 8px; text-align: right; color: #57534E;">₹${item.price.toLocaleString('en-IN')}</td>
      <td style="padding: 12px 8px; text-align: right; color: #57534E; font-weight: 600;">₹${(item.qty * item.price).toLocaleString('en-IN')}</td>
    </tr>
  `).join('');

  const content = `
    <h2 style="color: #1c1917; font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 24px; margin: 0 0 16px;">Order Confirmed!</h2>
    <p style="color: #57534E; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
      Hi ${params.customerName},<br><br>
      Thank you for your order <strong>${params.orderNo}</strong>. Here are your order details:
    </p>
    
    <div style="background: #f8f4ea; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
      <p style="margin: 0 0 8px;"><strong>Order Date:</strong> ${params.orderDate}</p>
      <p style="margin: 0 0 8px;"><strong>Return Date:</strong> ${params.returnDate}</p>
      <p style="margin: 0;"><strong>Duration:</strong> ${Math.ceil((new Date(params.returnDate).getTime() - new Date(params.orderDate).getTime()) / (1000 * 60 * 60 * 24))} days</p>
    </div>
    
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
      <thead>
        <tr style="background: #f8f4ea;">
          <th style="padding: 12px 8px; text-align: left; color: #57534E; font-size: 12px; text-transform: uppercase;">Item</th>
          <th style="padding: 12px 8px; text-align: center; color: #57534E; font-size: 12px; text-transform: uppercase;">Qty</th>
          <th style="padding: 12px 8px; text-align: right; color: #57534E; font-size: 12px; text-transform: uppercase;">Price/Day</th>
          <th style="padding: 12px 8px; text-align: right; color: #57534E; font-size: 12px; text-transform: uppercase;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
    </table>
    
    <div style="background: #fff4ed; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
      <p style="margin: 0 0 8px; color: #57534E;"><strong>Grand Total:</strong> <span style="color: #c2410c; font-size: 18px;">₹${params.grandTotal.toLocaleString('en-IN')}</span></p>
      <p style="margin: 0 0 8px; color: #57534E;"><strong>Advance Paid:</strong> <span style="color: #d97706;">₹${params.advancePaid.toLocaleString('en-IN')}</span></p>
      <p style="margin: 0; color: #c2410c; font-weight: 600; font-size: 18px;"><strong>Balance Due:</strong> <span>₹${params.balanceDue.toLocaleString('en-IN')}</span></p>
    </div>
    
    <p style="color: #57534E; font-size: 14px; line-height: 1.6; margin: 24px 0 0;">
      We'll contact you soon to confirm delivery details. Thank you for choosing Jay Jalaram Rentals!
    </p>
  `;
  return getBaseTemplate(content, `Order Confirmed - ${params.orderNo}`);
}

export function getOrderStatusUpdateEmail(params: OrderStatusUpdateEmailParams): string {
  const statusColors: Record<string, string> = {
    BOOKED: '#d97706',
    OUT_FOR_DELIVERY: '#c2410c',
    RETURN_INSPECTION: '#f97316',
    RETURNED_UNPAID: '#ef4444',
    SETTLED: '#10b981',
    OVERDUE: '#ef4444',
  };

  const content = `
    <h2 style="color: #1c1917; font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 24px; margin: 0 0 16px;">Order Status Updated</h2>
    <p style="color: #57534E; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
      Hi ${params.customerName},<br><br>
      Your order <strong>${params.orderNo}</strong> status has been updated:
    </p>
    
    <div style="display: flex; align-items: center; gap: 16px; margin: 24px 0; padding: 16px; background: #f8f4ea; border-radius: 8px;">
      <div style="flex: 1; text-align: center;">
        <p style="margin: 0 0 4px; color: #57534E; font-size: 12px; text-transform: uppercase;">Previous Status</p>
        <p style="margin: 0; color: ${statusColors[params.oldStatus] || '#57534E'}; font-weight: 600; font-size: 16px;">${params.oldStatus}</p>
      </div>
      <div style="color: #c2410c; font-size: 24px;">→</div>
      <div style="flex: 1; text-align: center;">
        <p style="margin: 0 0 4px; color: #57534E; font-size: 12px; text-transform: uppercase;">New Status</p>
        <p style="margin: 0; color: ${statusColors[params.newStatus] || '#57534E'}; font-weight: 600; font-size: 16px;">${params.newStatus}</p>
      </div>
    </div>
    
    <p style="color: #57534E; font-size: 14px; line-height: 1.6; margin: 24px 0 0;">
      ${params.newStatus === 'SETTLED' 
        ? 'Your order has been fully settled. Thank you for your business!'
        : params.newStatus === 'OUT_FOR_DELIVERY'
        ? 'Your order is out for delivery. Our team will contact you shortly.'
        : params.newStatus === 'RETURN_INSPECTION'
        ? 'Your returned items are being inspected. We\'ll update you soon.'
        : 'Your order status has been updated. Contact us if you have any questions.'}
    </p>
  `;
  return getBaseTemplate(content, `Order Status Updated - ${params.orderNo}`);
}

export function getPasswordResetEmail(params: PasswordResetEmailParams): string {
  const content = `
    <h2 style="color: #1c1917; font-family: 'Fraunces', Georgia, serif; font-weight: 600; font-size: 24px; margin: 0 0 16px;">Reset Your Password</h2>
    <p style="color: #57534E; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
      Hi ${params.userName},<br><br>
      You requested a password reset for your Jay Jalaram Rentals account. Click the button below to create a new password:
    </p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${params.resetUrl}" style="display: inline-block; background: #c2410c; color: white; padding: 14px 28px; border-radius: 8px; font-weight: 600; font-size: 16px; text-decoration: none; font-family: 'Plus Jakarta Sans', sans-serif;">
        Reset Password
      </a>
    </div>
    <p style="color: #9ca3af; font-size: 14px; line-height: 1.6; margin: 24px 0 0;">
      This link will expire in 1 hour. If you didn't request this, please ignore this email.
    </p>
  `;
  return getBaseTemplate(content, 'Reset Your Password');
}

// ===========================
// Send Email Functions
// ===========================

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<{ success: boolean; error?: string }> {
  // Try SendGrid first
  if (process.env.SENDGRID_API_KEY) {
    try {
      const sgMail = await import('@sendgrid/mail');
      sgMail.default.setApiKey(process.env.SENDGRID_API_KEY!);
      
      await sgMail.default.send({
        to: params.to,
        from: process.env.SENDGRID_FROM_EMAIL || 'noreply@jayjalaram.dpdns.org',
        subject: params.subject,
        html: params.html,
        text: params.text,
      });
      
      return { success: true };
    } catch (error) {
      console.error('SendGrid error:', error);
      // Fall through to nodemailer
    }
  }

  // Fallback to Nodemailer
  const transporter = createTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM_EMAIL || 'noreply@jayjalaram.dpdns.org',
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text,
      });
      
      return { success: true };
    } catch (error) {
      console.error('Nodemailer error:', error);
      return { success: false, error: 'Failed to send email' };
    }
  }

  return { success: false, error: 'No email provider configured' };
}

// ===========================
// High-level Email Functions
// ===========================

export async function sendPasswordResetEmail(params: PasswordResetEmailParams) {
  const html = getPasswordResetEmail({ resetUrl: params.resetUrl, userName: params.userName });
  
  return sendEmail({
    to: params.email,
    subject: 'Reset Your Password - Jay Jalaram Rentals',
    html,
  });
}

export async function sendOrderConfirmationEmail(params: OrderConfirmationEmailParams) {
  const html = getOrderConfirmationEmail(params);
  
  return sendEmail({
    to: params.email,
    subject: `Order Confirmed - ${params.orderNo} | Jay Jalaram Rentals`,
    html,
  });
}

export async function sendOrderStatusUpdateEmail(params: OrderStatusUpdateEmailParams) {
  const html = getOrderStatusUpdateEmail(params);
  
  return sendEmail({
    to: params.email,
    subject: `Order Status Updated - ${params.orderNo} | Jay Jalaram Rentals`,
    html,
  });
}

// Types are already exported via their interface declarations