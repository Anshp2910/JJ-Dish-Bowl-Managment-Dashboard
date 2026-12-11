# Custom Domain Setup Guide

## Domain: jayjalaram.dpdns.org

### Current Status:
- ✅ Domain is registered (via DigitalPlat One)
- ✅ DNS A records configured pointing to Vercel IPs
- ❌ Domain not yet verified in Vercel

### Vercel IPs (configured in DigitalPlat DNS):
- `216.198.79.3`
- `64.29.17.3`

---

## 🔧 How to Add Custom Domain to Vercel

### Option 1: Via Vercel Dashboard (Recommended)

1. **Go to**: https://vercel.com/dashboard
2. **Navigate to**: Your project `jay-jalaram-app` → Settings → Domains
3. **Click**: "Add Domain"
4. **Enter**: `jayjalaram.dpdns.org`
5. **Click**: "Add"
6. **Verify**: Vercel will check DNS records automatically (takes 5-30 minutes)

### Option 2: Via CLI

```bash
cd "C:\Jay Jalaram Dashboard\jay-jalaram-app"
npx vercel domains ls --scope anshp2910s-projects
```

Then follow the prompts to add and verify the domain.

---

## ⚠️ Important Note About Apex Domains

**For apex/root domains** (like `jayjalaram.dpdns.org` without `www`), you have two options:

### Option A: CNAME at Root (if supported by DigitalPlat)
If DigitalPlat supports CNAME records at the root:
- Type: CNAME
- Name: @
- Value: `jay-jalaram-app.vercel.app` (Vercel will provide this after domain verification)

### Option B: Use Subdomain (Recommended)
For better compatibility:
1. Create DNS record:
   - Type: CNAME
   - Name: `app`
   - Value: `jay-jalaram-app.vercel.app`
   
2. Access your app at: `app.jayjalaram.dpdns.org`

### Option C: Keep Current A Records
Your current A records pointing to Vercel IPs (216.198.79.3, 64.29.17.3) are correct for Vercel. Once Vercel sees the domain, it will verify ownership.

---

## ✅ Verification Steps

After adding the domain to Vercel:

1. **Check DNS propagation**:
   ```bash
   nslookup jayjalaram.dpdns.org 8.8.8.8
   ```
   Should return: `64.29.17.3` and `216.198.79.3`

2. **Wait 5-30 minutes** for DNS propagation

3. **Visit**: `https://jayjalaram.dpdns.org` in your browser

4. **Verify**: Should load your Jay Jalaram app with Clerk authentication

---

## 🔄 Alternative: Transfer Domain to Vercel

If you want full integration, you can transfer the domain to Vercel:

1. Go to Vercel Domains dashboard
2. Click "Transfer Domain"
3. Enter: `jayjalaram.dpdns.org`
4. Follow DNS transfer instructions from DigitalPlat
5. Complete transfer process

---

## 📋 Current DNS Configuration (DigitalPlat)

Make sure these records exist in DigitalPlat DNS:

| Type | Name | Value | TTL | Managed by |
|------|------|-------|-----|------------|
| A | @ | 216.198.79.3 | 3600 | manual |
| A | @ | 64.29.17.3 | 3600 | manual |
| (Optional) | www | 216.198.79.3 | 3600 | manual |
| (Optional) | www | 64.29.17.3 | 3600 | manual |

---

## 🎯 Result

Once completed:
- ✅ `jayjalaram.dpdns.org` → Your Vercel app
- ✅ Automatic HTTPS (Vercel provides SSL)
- ✅ Custom domain analytics in Vercel dashboard
- ✅ Improved performance with Vercel Edge Network

---

## 📞 Need Help?

- Vercel Docs: https://vercel.com/docs/concepts/domains
- DigitalPlat DNS Guide: Use the DNS management interface in DigitalPlat One
- Contact: Use the support options in DigitalPlat or Vercel dashboards