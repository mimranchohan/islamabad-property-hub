# 🚀 Deployment Guide — Direct Deal Real Estate

Next.js 16 + Prisma 7 + Supabase (Postgres) + NextAuth v5, deployed on Vercel.

---

## ⚠️ Step 0 — Security first (zaroori, sab se pehle)

Purana database password git history me leak ho chuka tha. Code se hata diya gaya hai,
lekin history se nahi jata — isliye password **rotate** karna zaroori hai.

1. **Supabase password reset karein**
   Supabase Dashboard → Settings → Database → **Reset database password**
   → naya password copy karein.

2. **`.env` ki dono URLs me naya password daalein** (`DATABASE_URL` aur `DIRECT_URL`).
   Agar password me `@ ! # $` jaise characters hain to URL-encode karein
   (`@` → `%40`, `!` → `%21`, `#` → `%23`).

3. **Purani dead files git se hata dein:**
   ```bash
   git rm prisma/seed.ts prisma/dev.db
   git commit -m "chore: remove deprecated sqlite seed + dev.db"
   ```

---

## Step 1 — Environment variables

`.env` (local) aur Vercel dono me yeh same honi chahiye:

| Variable | Description |
|---|---|
| `DATABASE_URL` | Supabase pooled URL (port **6543**, `?pgbouncer=true`) — runtime |
| `DIRECT_URL` | Supabase session URL (port **5432**) — migrations/seed |
| `AUTH_SECRET` | `openssl rand -base64 32` se generate |
| `NEXTAUTH_SECRET` | same value as `AUTH_SECRET` |
| `NEXTAUTH_URL` | `https://<your-app>.vercel.app` |
| `AUTH_TRUST_HOST` | `true` |
| `CRON_SECRET` | `openssl rand -base64 24` se generate |
| `NEXT_PUBLIC_SUPABASE_URL` | public, safe |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public, safe |

> Naye secrets generate karne ke liye:
> ```bash
> openssl rand -base64 32   # AUTH_SECRET
> openssl rand -base64 24   # CRON_SECRET
> ```

---

## Step 2 — Local par test

```bash
npm install
npm run db:push     # schema Supabase par bana deta hai
npm run db:seed     # super admin banata hai
npm run build       # production build verify
npm run start       # http://localhost:3000
```

Login: `changeyurstyle@gmail.com` / `admin123` → **foran password change karein.**

---

## Step 3 — Database setup (Supabase par)

```bash
npm run db:push     # tables banata hai (User, Property, Sector, ActivityLog, Backup)
npm run db:seed     # super admin seed
```

`db:push` `DIRECT_URL` (port 5432) use karta hai — yeh sahi hona zaroori hai.

---

## Step 4 — Vercel par deploy

1. Code GitHub par push karein.
2. Vercel par repo import karein.
3. **Settings → Environment Variables** me Step 1 ki saari values daalein
   (Production + Preview dono).
4. **Deploy** dabayein.
5. Framework auto-detect (Next.js). Build command: `next build` (default).

### Cron job
`vercel.json` me already configured hai:
- `/api/admin/backup/auto` — roz raat 2 baje (auto backup record).
Vercel automatically `Authorization: Bearer <CRON_SECRET>` header bhejta hai, isliye
`CRON_SECRET` Vercel env me set hona zaroori hai warna 401 aayega.

---

## Step 5 — Go-live checklist

- [ ] Supabase password rotate ho gaya
- [ ] Saari env vars Vercel me set hain
- [ ] `db:push` + `db:seed` chal gaye
- [ ] `npm run build` bina error pass hua
- [ ] Login chal raha hai, admin password change ho gaya
- [ ] `prisma/seed.ts` aur `prisma/dev.db` git se delete ho gaye
- [ ] Security headers/CSP active (already `next.config.ts` me set hain)

---

## Roles
- **Super Admin** (`changeyurstyle@gmail.com`): sirf yeh admins add/remove kar sakta hai
- **ADMIN**: agents manage, backups, sectors, sab properties
- **AGENT**: apni properties manage; default `isActive=false` (admin approve karta hai)

## Useful commands
```bash
npm run dev         # local dev server
npm run db:studio   # Prisma Studio (DB GUI)
npm run lint        # ESLint
```

---

## ⚡ Production Setup: Coolify + UAE/Singapore VPS + Cloudflare R2 Daily Backup

Yeh setup Pakistan se **ultra-fast (< 1ms DB latency, ~50–80ms server ping, zero cold starts)** aur **off-site automated backups** ke liye best hai.

### 1. VPS Server Setup (Singapore / UAE)
1. **Hetzner / DigitalOcean / Vultr / AWS Lightsail** par Ubuntu 24.04 LTS VPS lein (Location: **Singapore** ya **UAE/Dubai**, kam az kam 2 vCPU / 4 GB RAM recommended).
2. Firewall (UFW) par sirf zaroori ports kholein (Postgres port `5432` **band** rakhein):
   ```bash
   sudo ufw allow 22/tcp
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw allow 8000/tcp   # Coolify dashboard (baad mein domain lagne ke baad band kar sakte hain)
   sudo ufw enable
   ```
3. Coolify install karein:
   ```bash
   curl -fsSL https://cdn.coollabs.io/coolify/install.sh | sudo bash
   ```
   Dashboard kholein: `http://<YOUR_VPS_IP>:8000` aur admin account banayein.

---

### 2. Coolify mein PostgreSQL Database Banayein
1. Coolify → **Projects → Add Resource → Databases → PostgreSQL 16**.
2. Start dabayein aur **Internal Postgres URL** copy karein (e.g. `postgresql://postgres:<PASSWORD>@<CONTAINER_NAME>:5432/postgres`).
3. **Purane Supabase DB se data migrate karne ke liye** (optional, agar purane agents/properties shift karni hon):
   - Coolify Postgres ko temporarily public port (ya SSH tunnel) se connect karein ya VPS terminal se run karein:
   ```bash
   # 1) Supabase se backup dump lein (DIRECT_URL port 5432 use karein)
   pg_dump "<OLD_SUPABASE_DIRECT_URL>" --format=custom --no-owner --no-acl -f supabase_backup.dump

   # 2) Coolify ke naye Postgres mein restore karein
   pg_restore --no-owner --no-acl -d "<NEW_COOLIFY_POSTGRES_URL>" supabase_backup.dump
   ```

---

### 3. Next.js App Deploy Karein (Dockerfile Included)
Repo mein production `Dockerfile`, `.dockerignore`, `output: "standalone"`, aur `/api/health` endpoint pehle se ready hain:
1. Coolify → **Add Resource → Public/Private Git Repository** → `https://github.com/mimranchohan/islamabad-property-hub` (`master` branch).
2. **Build Pack:** `Dockerfile` (auto-detect ho jayega).
3. **Port:** `3000` | **Healthcheck Path:** `/api/health`.
4. **Environment Variables** add karein:
   - `DATABASE_URL` = Coolify internal Postgres URL
   - `DIRECT_URL` = Coolify internal Postgres URL
   - `AUTH_SECRET` = `openssl rand -base64 32`
   - `NEXTAUTH_SECRET` = same as `AUTH_SECRET`
   - `NEXTAUTH_URL` = `https://your-domain.com`
   - `AUTH_TRUST_HOST` = `true`
   - `CRON_SECRET` = `openssl rand -base64 24`
5. **Domains** mein apna domain dalein (Cloudflare DNS A record → VPS IP) aur **Deploy** click karein.
6. Pehli baar schema/seed chalana ho toh Coolify App → **Terminal** khol kar run karein:
   ```bash
   npx prisma db push
   npm run db:seed   # sirf fresh empty DB par
   ```

---

### 4. Cloudflare R2 Daily Automated Backups
1. **Cloudflare Dashboard → R2 Object Storage → Create Bucket** (e.g. `property-hub-backups`).
2. **Manage R2 API Tokens → Create API Token** (Object Read & Write permission sirf is bucket ke liye). Note karein:
   - **Access Key ID**
   - **Secret Access Key**
   - **S3 Endpoint:** `https://<CLOUDFLARE_ACCOUNT_ID>.r2.cloudflarestorage.com`
3. **Bucket Settings → Object Lifecycle Rules:** 30 days ke baad purane backups auto-delete karne ka rule lagayein (cost minimal rahegi).
4. **Coolify mein connect karein (Recommended — Built-in UI):**
   - Coolify → **S3 Storages → Add**: R2 Endpoint, Bucket, Region `auto`, Access Key, Secret Key save karein.
   - Coolify → **PostgreSQL Resource → Backups → Add Backup Schedule**:
     - Frequency: `0 2 * * *` (roz raat 2:00 AM)
     - S3 Storage: apna R2 storage select karein
     - Retention: `30` backups
   - **"Backup Now"** click karke verify karein ke R2 bucket mein `.dmp`/`.sql` file upload ho gayi hai.

*(Optional)* Repo mein `scripts/backup-to-r2.sh` bhi mojood hai agar aap custom VPS cron job ke zariye backup lena chahein.

---

### 5. Optional Daily Cleanup Cron (Coolify Scheduled Tasks)
Coolify → App → **Scheduled Tasks → Add**:
- **Log Cleanup (90+ din purane logs delete):** `0 3 * * 0` → `curl -fsS -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3000/api/admin/cleanup`
