# Handmade Hub
Crafted with Love. Made by Artisans.

## Problem statement
Small artisans need an online marketplace to showcase and sell handmade products.

## Objective
Create a simple frontend for browsing products, filtering categories, managing a cart and listing products. Supabase stores the marketplace data and FastAPI provides the backend API.

## Technologies
- HTML5
- CSS3
- Vanilla JavaScript
- Python
- FastAPI
- Supabase

## Folder structure
    index.html
    css/style.css
    js/script.js
    images/
    backend/main.py
    backend/supabase_schema.sql
    backend/requirements.txt
    backend/.env
    render.yaml
    vercel.json
    README.md

## Supabase setup
1. Open the Supabase project SQL Editor.
2. Run the complete contents of `backend/supabase_schema.sql`.
3. Keep `backend/.env` private. It contains the project URL and API keys for this app.

Use the publishable key for regular requests and the secret key only for server-side demo-order recording. Never place the secret key in browser JavaScript or commit `.env`.

## Public marketplace
- Visitors can browse, use the cart, and submit product listings without an account.
- Product listings and seller details are public.
- Keep `SUPABASE_SECRET_KEY` in `backend/.env` for server-side demo-order recording. Never put it in frontend files or commit `.env`.
- In the Supabase SQL Editor, run `backend/supabase_schema.sql` to create the tables and permit public product inserts.

The **Buy now** button records a simulated demo order; it does not collect payment.

## Run the application
Install the backend packages:

    python -m pip install -r backend/requirements.txt

Start the FastAPI server:

    python -m uvicorn backend.main:app --reload

Open `http://127.0.0.1:8000/docs` to test the API.

Start a second local server for the static page:

    python -m http.server 4173

Then open `http://127.0.0.1:4173`.

The frontend also keeps a temporary local-storage fallback if the FastAPI server is offline.
The cart's **Buy now** button records a simulated demo order; no payment is processed.

## Deploy to Render and Vercel
The Render Blueprint deploys FastAPI; Vercel builds and hosts the static storefront.

1. In Render, create a Blueprint from this repository and set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` when prompted. Copy the deployed API base URL.
2. In Vercel, import this repository from its root and set `HANDMADE_HUB_API_URL` to the Render API base URL. `vercel.json` runs the static build and publishes `dist/`.
3. After Vercel gives the site a URL, set Render's `CORS_ORIGINS` to that exact origin (for example, `https://your-site.vercel.app`) and redeploy the API. Separate multiple origins with commas.
4. Confirm the Supabase schema has been applied. The publishable key is used for public product/cart requests; the secret key stays only in Render's environment.

Public product submissions are unauthenticated and demo orders are not payments. Add moderation and abuse controls before using the marketplace for real customers.

## Main API routes
- `GET /api/products`
- `POST /api/products`
- `POST /api/orders/{session_id}`
- `GET /api/cart/{session_id}`
- `POST /api/cart/{session_id}/items`
- `PATCH /api/cart/{session_id}/items/{product_id}`
- `DELETE /api/cart/{session_id}/items/{product_id}`
- `DELETE /api/cart/{session_id}`

## Future improvements
Real payment processing, image upload, seller accounts, moderation, editing listings and order history.

## Sample photo credits
Sample product photos are downloaded locally from Pexels so the page does not depend on remote image loading:
- [Ceramic vases](https://www.pexels.com/photo/handcrafted-ceramic-vases-on-display-29286721/)
- [Handmade planters](https://www.pexels.com/photo/whimsical-face-planters-with-succulents-outdoors-33866725/)
- [Beaded necklace](https://www.pexels.com/photo/elegant-beaded-necklace-on-magazine-flat-lay-34198259/)
- [Handmade earrings](https://www.pexels.com/photo/close-up-photo-of-earrings-with-beads-9704263/)
- [Abstract painting](https://www.pexels.com/photo/white-and-red-abstract-painting-1774301/)
- [Macrame wall hanging](https://www.pexels.com/photo/handmade-twine-decoration-12180309/)
- [Wooden bowls](https://www.pexels.com/photo/handcrafted-wooden-bowls-from-trinidad-and-tobago-31703678/)
- [Woven natural-fiber bags](https://www.pexels.com/photo/hanging-natural-fiber-bags-in-market-display-37866139/)
