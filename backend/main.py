import os
from pathlib import Path
from uuid import uuid4

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field


# Load environment values from backend/.env
load_dotenv(Path(__file__).parent / ".env")

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_API_KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY", "") or os.getenv("SUPABASE_ANON_KEY", "")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SECRET_KEY", "") or os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
MAX_PRODUCT_IMAGE_SIZE = 4 * 1024 * 1024
PRODUCT_IMAGE_BUCKET = "product-images"
PRODUCT_IMAGE_EXTENSIONS = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}
CORS_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv("CORS_ORIGINS", "http://127.0.0.1:4173").split(",")
    if origin.strip()
]

app = FastAPI(title="Handmade Hub API")

# Allow the static HTML page to call this API during local development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ProductInput(BaseModel):
    name: str = Field(min_length=1)
    category: str = Field(min_length=1)
    price: float = Field(gt=0)
    artisan: str = Field(min_length=1)
    description: str = Field(min_length=1)
    image: str = "images/default.jpg"


class CartInput(BaseModel):
    product_id: int
    quantity: int = Field(default=1, ge=1)


def supabase_configured():
    return SUPABASE_URL != "" and SUPABASE_API_KEY != ""


def supabase_headers(use_service_role=False):
    api_key = SUPABASE_API_KEY
    if use_service_role:
        if not SUPABASE_SERVICE_ROLE_KEY:
            raise HTTPException(status_code=503, detail="A server-only Supabase secret key is required.")
        api_key = SUPABASE_SERVICE_ROLE_KEY

    headers = {
        "apikey": api_key,
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    }
    if api_key.startswith("eyJ"):
        headers["Authorization"] = "Bearer " + api_key
    return headers


async def supabase_request(
    method,
    path,
    params=None,
    json=None,
    use_service_role=False,
):
    if not supabase_configured():
        raise HTTPException(
            status_code=500,
            detail="Supabase is not configured. Copy backend/.env.example to backend/.env.",
        )

    url = SUPABASE_URL + "/rest/v1/" + path

    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.request(
            method,
            url,
            headers=supabase_headers(use_service_role),
            params=params,
            json=json,
        )

    if response.status_code >= 400:
        raise HTTPException(status_code=response.status_code, detail=response.text)

    if response.status_code == 204:
        return []
    return response.json()


@app.get("/api/health")
async def health():
    return {"status": "ok", "database": "supabase" if supabase_configured() else "not configured"}


@app.get("/api/products")
async def get_products():
    rows = await supabase_request(
        "GET",
        "products",
        params={"select": "*", "order": "id.asc"},
    )
    return rows


@app.post("/api/products")
async def create_product(product: ProductInput):
    rows = await supabase_request(
        "POST",
        "products",
        json={
            "name": product.name,
            "category": product.category,
            "price": product.price,
            "artisan": product.artisan,
            "description": product.description,
            "image": product.image,
        },
    )
    return rows[0]


def has_valid_product_image_signature(content_type: str, image_data: bytes) -> bool:
    if content_type == "image/jpeg":
        return image_data.startswith(b"\xff\xd8\xff")
    if content_type == "image/png":
        return image_data.startswith(b"\x89PNG\r\n\x1a\n")
    if content_type == "image/webp":
        return image_data.startswith(b"RIFF") and image_data[8:12] == b"WEBP"
    return False


@app.post("/api/product-images")
async def upload_product_image(request: Request):
    if not SUPABASE_URL:
        raise HTTPException(status_code=503, detail="SUPABASE_URL is not configured.")
    if not SUPABASE_SERVICE_ROLE_KEY:
        raise HTTPException(status_code=503, detail="A server-only Supabase secret key is required for image uploads.")

    content_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    extension = PRODUCT_IMAGE_EXTENSIONS.get(content_type)
    if extension is None:
        raise HTTPException(status_code=415, detail="Choose a JPG, PNG, or WebP image.")

    image_data = await request.body()
    if not image_data:
        raise HTTPException(status_code=400, detail="Choose an image to upload.")
    if len(image_data) > MAX_PRODUCT_IMAGE_SIZE:
        raise HTTPException(status_code=413, detail="Choose an image that is 4 MB or smaller.")
    if not has_valid_product_image_signature(content_type, image_data):
        raise HTTPException(status_code=415, detail="The selected file is not a valid supported image.")

    file_name = uuid4().hex + "." + extension
    upload_url = SUPABASE_URL + "/storage/v1/object/" + PRODUCT_IMAGE_BUCKET + "/" + file_name
    headers = supabase_headers(use_service_role=True)
    headers.update({
        "Content-Type": content_type,
        "Cache-Control": "max-age=31536000",
        "x-upsert": "false",
    })

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(upload_url, content=image_data, headers=headers)
    except httpx.RequestError as error:
        raise HTTPException(status_code=502, detail="Could not connect to Supabase Storage.") from error

    if response.status_code >= 400:
        raise HTTPException(
            status_code=502,
            detail="Supabase Storage rejected the image upload. Check the product-images bucket and its limits.",
        )

    public_url = (
        SUPABASE_URL
        + "/storage/v1/object/public/"
        + PRODUCT_IMAGE_BUCKET
        + "/"
        + file_name
    )
    return {"url": public_url}


@app.post("/api/orders/{session_id}")
async def create_demo_order(session_id: str):
    if not SUPABASE_SERVICE_ROLE_KEY:
        raise HTTPException(
            status_code=503,
            detail="Set SUPABASE_SECRET_KEY in backend/.env to record demo orders.",
        )

    return await supabase_request(
        "POST",
        "rpc/create_demo_order",
        json={"p_session_id": session_id, "p_customer_id": None},
        use_service_role=True,
    )


@app.get("/api/cart/{session_id}")
async def get_cart(session_id: str):
    cart_rows = await supabase_request(
        "GET",
        "cart_items",
        params={
            "select": "product_id,quantity",
            "session_id": "eq." + session_id,
        },
    )

    if len(cart_rows) == 0:
        return []

    product_ids = [str(row["product_id"]) for row in cart_rows]
    product_filter = "(" + ",".join(product_ids) + ")"
    product_rows = await supabase_request(
        "GET",
        "products",
        params={"select": "*", "id": "in." + product_filter},
    )

    products_by_id = {}
    for product in product_rows:
        products_by_id[product["id"]] = product

    cart = []
    for row in cart_rows:
        product = products_by_id.get(row["product_id"])
        if product:
            cart.append({
                "product": product,
                "quantity": row["quantity"],
            })
    return cart


@app.post("/api/cart/{session_id}/items")
async def add_cart_item(session_id: str, item: CartInput):
    existing = await supabase_request(
        "GET",
        "cart_items",
        params={
            "select": "id,quantity",
            "session_id": "eq." + session_id,
            "product_id": "eq." + str(item.product_id),
        },
    )

    if existing:
        quantity = existing[0]["quantity"] + item.quantity
        await supabase_request(
            "PATCH",
            "cart_items",
            params={
                "session_id": "eq." + session_id,
                "product_id": "eq." + str(item.product_id),
            },
            json={"quantity": quantity},
        )
    else:
        await supabase_request(
            "POST",
            "cart_items",
            json={
                "session_id": session_id,
                "product_id": item.product_id,
                "quantity": item.quantity,
            },
        )
    return await get_cart(session_id)


@app.patch("/api/cart/{session_id}/items/{product_id}")
async def update_cart_item(session_id: str, product_id: int, item: CartInput):
    if item.quantity <= 0:
        return await remove_cart_item(session_id, product_id)

    await supabase_request(
        "PATCH",
        "cart_items",
        params={
            "session_id": "eq." + session_id,
            "product_id": "eq." + str(product_id),
        },
        json={"quantity": item.quantity},
    )
    return await get_cart(session_id)


@app.delete("/api/cart/{session_id}/items/{product_id}")
async def remove_cart_item(session_id: str, product_id: int):
    await supabase_request(
        "DELETE",
        "cart_items",
        params={
            "session_id": "eq." + session_id,
            "product_id": "eq." + str(product_id),
        },
    )
    return await get_cart(session_id)


@app.delete("/api/cart/{session_id}")
async def clear_cart(session_id: str):
    await supabase_request(
        "DELETE",
        "cart_items",
        params={"session_id": "eq." + session_id},
    )
    return []


app.mount("/", StaticFiles(directory="dist", html=True, check_dir=False), name="frontend")
