# TECH X Supabase Setup

This repository uses Supabase for the product database, admin sign-in, and product photo storage.

## 1. Create a Supabase project

1. Sign in to https://supabase.com/dashboard.
2. Create a new project for TECH X.
3. Save the database password somewhere private. It is not needed in the website files.

## 2. Create the database and photo bucket

1. Open the TECH X project.
2. Go to **SQL Editor**.
3. Open this repository's `supabase-setup.sql` file.
4. Copy the complete SQL into a new SQL query and run it.
5. Confirm the `products` table exists in **Table Editor** and the `product-images` bucket exists in **Storage**.

The script enables Row Level Security. Public visitors can read active products and public product photos. Authenticated users can manage products and upload photos.

## 3. Create exactly one Admin login

1. Open **Authentication → Sign In / Providers**.
2. Keep Email provider enabled.
3. Turn off / disable **Allow new users to sign up**.
4. Open **Authentication → Users** and choose **Add user**.
5. Create the single TECH X admin email and password. Keep the password private.

Important: the SQL policies allow authenticated users to manage the catalogue. Therefore, keep public sign-ups disabled and create only the one trusted admin user for this project.

## 4. Connect the website

1. In the Supabase project, open **Project Settings → API** (or the project's API keys page).
2. Copy the **Project URL**.
3. Copy the **Publishable key** (or legacy **anon** public key).
4. In this repository, open `supabase-config.js`.
5. Replace the two placeholder strings:
   - `YOUR_SUPABASE_PROJECT_URL`
   - `YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY`
6. Commit the change to GitHub.

Never put a `service_role`, secret key, database password, or admin password in website code. The website is public, so its publishable/anon key is expected to be visible.

## 5. Test the complete flow

1. Wait for GitHub Pages to publish the latest commit.
2. Open `https://tomvyse2024.github.io/techx/admin.html`.
3. Sign in with the one admin account.
4. Add a test product with at least one JPG/PNG/WEBP photo.
5. Save it, then open the public TECH X website.
6. Confirm the product, price, photo, category, stock status, and Telegram/TikTok links appear.
7. Set stock to zero and confirm **SOLD OUT** appears while the order links remain visible.
8. Delete the test product when the test is complete.

## Product image limits

- Up to 8 photos per product.
- JPG, PNG, or WEBP.
- Maximum 5 MB per image.
- Product photos are stored in the public `product-images` bucket; do not upload private documents or personal images.
