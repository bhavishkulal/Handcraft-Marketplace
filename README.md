# Handmade Hub
Crafted with Love. Made by Artisans.

## Live website
[Open Handmade Hub](https://handcraft-marketplace-sooty.vercel.app/)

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

## Project structure
```text
handmade-hub/
|-- app.py                        # Vercel entry point for the FastAPI application
|-- index.html                    # Storefront page
|-- pyproject.toml                # Python dependencies and Vercel settings
|-- vercel.json                   # Vercel frontend build command
|-- README.md                     # Setup, deployment, and project guide
|-- .gitignore                    # Keeps secrets and generated files out of Git
|
|-- css/
|   `-- style.css                 # Storefront layout and visual styles
|
|-- js/
|   |-- config.js                 # Local API URL for development
|   `-- script.js                 # Product browsing, cart, and seller form
|
|-- images/                       # Product photos and image fallback
|
|-- scripts/
|   `-- build-frontend.js         # Prepares static files for Vercel
|
|-- tests/
|   `-- test_product_image_upload.py # Upload validation and Storage request tests
|
`-- backend/
    |-- main.py                   # FastAPI routes and Supabase requests
    |-- supabase_schema.sql       # Database tables, policies, and demo-order function
    |-- requirements.txt          # Dependencies for local backend development
    |-- .env.example              # Template for local environment variables
    `-- .env                      # Local secrets only; ignored by Git
```

### How the parts work together
```text
Visitor's browser
    |  storefront: index.html + css/ + js/ + images/
    |  requests to /api/...
    v
app.py -> backend/main.py (FastAPI)
    |  reads server-side Supabase environment variables
    v
Supabase (products, carts, and demo orders)

Vercel runs scripts/build-frontend.js to prepare the storefront
and uses pyproject.toml and vercel.json for the Python app and build settings.
```

## Supabase setup
1. Open the Supabase project SQL Editor.
2. Run the complete contents of `backend/supabase_schema.sql`. If the tables already exist, run the updated script again to create the `product-images` Storage bucket.
3. Keep `backend/.env` private. It contains the project URL and API keys for this app.

Use the publishable key for regular requests. The secret key is only used server-side for demo-order recording and product image uploads. Never place it in browser JavaScript or commit `.env`.

## Public marketplace
- Visitors can browse, use the cart, and submit product listings without an account.
- Product listings and seller details are public.
- Seller photos are uploaded to the public `product-images` bucket. JPG, PNG, and WebP files up to 4 MB are accepted.
- Keep `SUPABASE_SECRET_KEY` in `backend/.env` for server-side demo-order recording and image uploads. Never put it in frontend files or commit `.env`.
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

## Deploy to Vercel
Vercel serves the static storefront and runs FastAPI as a Python Function on the same domain.

1. Import this repository into Vercel and set its Root Directory to the repository root, not `backend`. Vercel uses `app.py` and the dependencies in `pyproject.toml`; `vercel.json` runs the frontend build.
2. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` in Vercel's project environment variables. Keep the secret key server-side.
3. Leave `HANDMADE_HUB_API_URL` unset to use same-origin `/api/...` requests. Set it only if the API is hosted at a separate HTTPS URL.
4. Confirm the Supabase schema has been applied. The publishable key is used for public product/cart requests; the secret key is used by FastAPI for demo-order recording and image uploads.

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
Real payment processing, seller accounts, moderation, editing listings and order history.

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
