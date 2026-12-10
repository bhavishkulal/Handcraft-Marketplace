// ===== 1. Data =====
const API_BASE_URL = window.HANDMADE_HUB_API_URL;
const MAX_PRODUCT_IMAGE_SIZE = 4 * 1024 * 1024;
const PRODUCT_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
let cartSessionId = localStorage.getItem("handmadeHubSession");

localStorage.removeItem("handmadeHubAccessToken");
localStorage.removeItem("handmadeHubRefreshToken");

// A browser session id keeps different demo carts separate.
if (!cartSessionId) {
    cartSessionId = "cart-" + Date.now();
    localStorage.setItem("handmadeHubSession", cartSessionId);
}

// To add a category, add one line here
const categories = [
    { name: "Pottery", label: "Pottery", image: "images/pottery.jpg" },
    { name: "Jewellery", label: "Handmade Jewellery", image: "images/jewellery.jpg" },
    { name: "Paintings", label: "Paintings", image: "images/painting.jpg" },
    { name: "Home Decor", label: "Home Decor", image: "images/home-decor.jpg" },
    { name: "Wood Crafts", label: "Wood Crafts", image: "images/wood-crafts.jpg" },
    { name: "Accessories", label: "Handmade Accessories", image: "images/accessories.jpg" }
];

// Makes one product object
function makeProduct(id, name, category, price, artisan, description, image) {
    return { id: id, name: name, category: category, price: price, artisan: artisan, description: description, image: image };
}

const defaultProducts = [
    makeProduct(1, "Handmade Clay Vase", "Pottery", 599, "Ravi Crafts", "Hand-thrown clay vase.", "images/pottery.jpg"),
    makeProduct(2, "Terracotta Planter", "Pottery", 399, "Mitti Studio", "Breathable planter for indoor plants.", "images/pottery-planter.jpg"),
    makeProduct(3, "Beaded Necklace", "Jewellery", 799, "Meera Designs", "Colourful hand-strung beads.", "images/jewellery.jpg"),
    makeProduct(4, "Handmade Earrings", "Jewellery", 299, "Meera Designs", "Lightweight everyday earrings.", "images/earrings.jpg"),
    makeProduct(5, "Abstract Canvas Painting", "Paintings", 1499, "Anu Arts", "Acrylic painting on canvas.", "images/painting.jpg"),
    makeProduct(6, "Wooden Wall Hanging", "Home Decor", 899, "Kala Ghar", "Warm accent for any wall.", "images/home-decor.jpg"),
    makeProduct(7, "Carved Wooden Bowl", "Wood Crafts", 699, "Suresh Woodworks", "Hand-carved serving bowl.", "images/wood-crafts.jpg"),
    makeProduct(8, "Handmade Jute Bag", "Accessories", 499, "Green Weaves", "Sturdy, reusable jute bag.", "images/accessories.jpg")
];

let sellerProducts = []; // added through the form
let products = [];       // default + seller products
let cart = [];           // items look like { id: 1, quantity: 2 }
let selectedCategory = "All";
let cartSyncQueue = Promise.resolve();

// ===== 2. Database and LocalStorage =====
// Saves temporary demo data if FastAPI or Supabase is unavailable.
function saveToLocalStorage() {
    localStorage.setItem("sellerProducts", JSON.stringify(sellerProducts));
    localStorage.setItem("cart", JSON.stringify(cart));
}

// Converts the FastAPI cart response into the simple cart format used by this page.
function normalizeDatabaseCart(databaseCart) {
    return databaseCart.map(function (row) {
        return { id: row.product.id, quantity: row.quantity };
    });
}

// Loads products and cart items from Supabase through FastAPI.
async function loadFromDatabase() {
    try {
        const productResponse = await fetch(API_BASE_URL + "/api/products");
        if (!productResponse.ok) {
            throw new Error("Could not load products");
        }
        const databaseProducts = await productResponse.json();
        products = databaseProducts.length > 0 ? databaseProducts : defaultProducts;

        const cartResponse = await fetch(API_BASE_URL + "/api/cart/" + cartSessionId);
        if (cartResponse.ok) {
            const databaseCart = await cartResponse.json();
            cart = normalizeDatabaseCart(databaseCart);
        }
    } catch (error) {
        sellerProducts = JSON.parse(localStorage.getItem("sellerProducts")) || [];
        cart = JSON.parse(localStorage.getItem("cart")) || [];
        products = defaultProducts.concat(sellerProducts);
        cart = cart.filter(function (item) {
            return findProduct(item.id) !== undefined;
        });
    }
}

// ===== 3. Helpers =====
function findProduct(id) {
    return products.find(function (product) {
        return product.id === id;
    });
}

// Formats 1499 as ₹1,499
function formatPrice(amount) {
    return "₹" + amount.toLocaleString("en-IN");
}

// Stops typed text from being treated as HTML
function safeText(text) {
    const box = document.createElement("div");
    box.textContent = text;
    return box.innerHTML.replace(/"/g, "&quot;");
}

let toastTimer;
function showMessage(text) {
    const toast = document.getElementById("toast");
    toast.textContent = text;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
        toast.classList.add("hidden");
    }, 2000);
}

async function readApiResponse(response) {
    let result = {};
    try {
        result = await response.json();
    } catch (error) {
        result = {};
    }

    if (!response.ok) {
        throw new Error(result.detail || result.message || "The request could not be completed.");
    }
    return result;
}

// ===== 4. Categories and products =====
// Builds category buttons and the form's dropdown
function displayCategories() {
    let buttons = '<button class="category" data-name="All"><img src="images/default.jpg" alt="">All Products</button>';
    let options = '<option value="">Choose a category</option>';

    for (const category of categories) {
        buttons += '<button class="category" data-name="' + category.name + '"><img src="' + category.image + '" alt="">' + category.label + '</button>';
        options += '<option value="' + category.name + '">' + category.label + '</option>';
    }

    document.getElementById("categoryList").innerHTML = buttons;
    document.getElementById("productCategory").innerHTML = options;
}

// Returns products matching BOTH the category and the search text
function filterProducts() {
    const searchText = document.getElementById("searchInput").value.trim().toLowerCase();

    return products.filter(function (product) {
        const categoryMatches = selectedCategory === "All" || product.category === selectedCategory;
        const nameMatches = product.name.toLowerCase().includes(searchText);
        return categoryMatches && nameMatches;
    });
}

// Shows the product cards
function displayProducts() {
    const list = filterProducts();

    const cards = list.map(function (product) {
        return `
        <article class="product-card">
            <div class="product-image-wrap">
                <img src="${safeText(product.image)}" alt="${safeText(product.name)}"
                     onerror="this.onerror=null; this.src='images/default.jpg';">
                <span class="category-pill">${safeText(product.category)}</span>
            </div>
            <div class="card-body">
                <div class="card-title-row">
                    <h3>${safeText(product.name)}</h3>
                    <p class="price">${formatPrice(product.price)}</p>
                </div>
                <p class="artisan">By ${safeText(product.artisan)}</p>
                <p class="description">${safeText(product.description)}</p>
                <button class="card-add" type="button" data-id="${product.id}">Add to cart</button>
            </div>
        </article>`;
    });

    document.getElementById("productGrid").innerHTML = cards.join("");
    document.getElementById("noResults").classList.toggle("hidden", list.length > 0);

    // Highlight the selected category
    for (const button of document.querySelectorAll(".category")) {
        button.classList.toggle("active", button.dataset.name === selectedCategory);
    }
}

// ===== 5. Cart =====
function addToCart(id) {
    const product = findProduct(id);
    if (!product) {
        return;
    }

    // Update the visible cart first so adding an item feels immediate.
    const item = cart.find(function (cartItem) {
        return cartItem.id === id;
    });

    if (item) {
        item.quantity = item.quantity + 1;
    } else {
        cart.push({ id: id, quantity: 1 });
    }

    updateCart();
    showMessage(product.name + " added to cart");

    // Keep requests in click order while the server saves them in the background.
    cartSyncQueue = cartSyncQueue.then(async function () {
        try {
            const response = await fetch(API_BASE_URL + "/api/cart/" + cartSessionId + "/items", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ product_id: id, quantity: 1 })
            });

            if (!response.ok) {
                throw new Error("The server could not save this cart item.");
            }
        } catch (error) {
            console.error("Cart sync failed:", error);
            showMessage("Added on this device, but could not sync with the server.");
        }
    });
}

// change is +1 or -1
async function updateQuantity(id, change) {
    const item = cart.find(function (cartItem) {
        return cartItem.id === id;
    });
    const newQuantity = item.quantity + change;

    if (newQuantity <= 0) {
        removeFromCart(id);
        return;
    }

    try {
        const response = await fetch(API_BASE_URL + "/api/cart/" + cartSessionId + "/items/" + id, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ product_id: id, quantity: newQuantity })
        });
        if (response.ok) {
            const databaseCart = await response.json();
            cart = normalizeDatabaseCart(databaseCart);
            updateCart();
            return;
        }
    } catch (error) {
        // Use the local cart when FastAPI is not running.
    }

    item.quantity = newQuantity;
    updateCart();
}

async function removeFromCart(id) {
    try {
        const response = await fetch(API_BASE_URL + "/api/cart/" + cartSessionId + "/items/" + id, {
            method: "DELETE"
        });
        if (response.ok) {
            const databaseCart = await response.json();
            cart = normalizeDatabaseCart(databaseCart);
            updateCart();
            return;
        }
    } catch (error) {
        // Use the local cart when FastAPI is not running.
    }

    cart = cart.filter(function (item) {
        return item.id !== id;
    });
    updateCart();
}

function calculateTotal() {
    let total = 0;
    for (const item of cart) {
        total = total + findProduct(item.id).price * item.quantity;
    }
    return total;
}

function displayCart() {
    let html = "";
    let count = 0;

    for (const item of cart) {
        const product = findProduct(item.id);
        count = count + item.quantity;
        html += `
        <div class="cart-item">
            <img class="cart-thumb" src="${safeText(product.image)}" alt=""
                 onerror="this.onerror=null; this.src='images/default.jpg';">
            <div>
                <strong>${safeText(product.name)}</strong>
                <small>Subtotal: ${formatPrice(product.price * item.quantity)}</small>
                <div class="cart-controls">
                    <button class="quantity-button" type="button" data-action="decrease" data-id="${item.id}" aria-label="Decrease quantity">−</button>
                    <span>${item.quantity}</span>
                    <button class="quantity-button" type="button" data-action="increase" data-id="${item.id}" aria-label="Increase quantity">+</button>
                    <button class="remove-button" type="button" data-action="remove" data-id="${item.id}">Remove</button>
                </div>
            </div>
            <span class="cart-item-price">${formatPrice(product.price)}</span>
        </div>`;
    }

    document.getElementById("cartItems").innerHTML = html || '<p class="cart-empty">Your cart is waiting for something beautiful.</p>';
    document.getElementById("cartCount").textContent = count;
    document.getElementById("cartTotal").textContent = formatPrice(calculateTotal());
    document.getElementById("buyButton").disabled = cart.length === 0;
}

// Save and redraw after every cart change
function updateCart() {
    saveToLocalStorage();
    displayCart();
}

// ===== 6. Seller form =====
async function addNewProduct(event) {
    event.preventDefault(); // stop page reload

    const message = document.getElementById("formMessage");
    const artisan = document.getElementById("artisanName").value.trim();
    const name = document.getElementById("productName").value.trim();
    const category = document.getElementById("productCategory").value;
    const price = Number(document.getElementById("productPrice").value);
    const description = document.getElementById("productDescription").value.trim();
    const imageFile = document.getElementById("productImage").files[0] || null;

    // Validation: add new conditions here
    message.className = "error";
    if (artisan === "" || name === "" || category === "" || description === "") {
        message.textContent = "Fill in artisan name, product name, category and description.";
        return;
    }
    if (!Number.isFinite(price) || price <= 0) {
        message.textContent = "Enter a price greater than 0.";
        return;
    }
    if (imageFile && !PRODUCT_IMAGE_TYPES.has(imageFile.type)) {
        message.textContent = "Choose a JPG, PNG, or WebP image.";
        return;
    }
    if (imageFile && imageFile.size > MAX_PRODUCT_IMAGE_SIZE) {
        message.textContent = "Choose an image that is 4 MB or smaller.";
        return;
    }

    const submitButton = event.currentTarget.querySelector('button[type="submit"]');
    let image = "images/default.jpg";
    try {
        submitButton.disabled = true;
        message.className = "form-message";
        if (imageFile) {
            message.textContent = "Uploading image...";
            const uploadResponse = await fetch(API_BASE_URL + "/api/product-images", {
                method: "POST",
                headers: { "Content-Type": imageFile.type },
                body: imageFile
            });
            const uploadResult = await readApiResponse(uploadResponse);
            if (typeof uploadResult.url !== "string") {
                throw new Error("The image upload did not return a URL.");
            }
            image = uploadResult.url;
        }

        message.textContent = "Saving product...";
        const response = await fetch(API_BASE_URL + "/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name,
                category: category,
                price: price,
                artisan: artisan,
                description: description,
                image: image || "images/default.jpg"
            })
        });

        const product = await readApiResponse(response);
        products.push(product);
        document.getElementById("sellerForm").reset();
        message.className = "success";
        message.textContent = imageFile
            ? "Image and product saved to Supabase."
            : "Product saved to Supabase.";
        resetFilters();
    } catch (error) {
        message.className = "error form-message";
        message.textContent = error.message;
    } finally {
        submitButton.disabled = false;
    }
}

// ===== 7. Event listeners =====
function resetFilters() {
    selectedCategory = "All";
    document.getElementById("searchInput").value = "";
    displayProducts();
}

function searchProducts() {
    displayProducts();
}

document.getElementById("searchInput").addEventListener("input", searchProducts);
document.getElementById("resetButton").addEventListener("click", resetFilters);
document.getElementById("sellerForm").addEventListener("submit", addNewProduct);

document.getElementById("categoryList").addEventListener("click", function (event) {
    const button = event.target.closest(".category");
    if (button) {
        selectedCategory = button.dataset.name;
        displayProducts();
        document.getElementById("products").scrollIntoView();
    }
});

document.getElementById("productGrid").addEventListener("click", function (event) {
    if (event.target.dataset.id) {
        addToCart(Number(event.target.dataset.id));
    }
});

document.getElementById("cartItems").addEventListener("click", function (event) {
    const action = event.target.dataset.action;
    const id = Number(event.target.dataset.id);

    if (action === "increase") {
        updateQuantity(id, 1);
    } else if (action === "decrease") {
        updateQuantity(id, -1);
    } else if (action === "remove") {
        removeFromCart(id);
    }
});

document.getElementById("clearCart").addEventListener("click", async function () {
    try {
        const response = await fetch(API_BASE_URL + "/api/cart/" + cartSessionId, {
            method: "DELETE"
        });
        if (response.ok) {
            cart = [];
            updateCart();
            return;
        }
    } catch (error) {
        // Use the local cart when FastAPI is not running.
    }

    cart = [];
    updateCart();
});

document.getElementById("buyButton").addEventListener("click", async function () {
    if (cart.length === 0) {
        return;
    }

    const button = document.getElementById("buyButton");
    button.disabled = true;
    try {
        await cartSyncQueue;
        const order = await readApiResponse(await fetch(
            API_BASE_URL + "/api/orders/" + cartSessionId,
            { method: "POST", headers: { "Content-Type": "application/json" } }
        ));
        cart = [];
        updateCart();
        showMessage("Demo order #" + order.id + " recorded. No payment was taken.");
    } catch (error) {
        showMessage(error.message);
        console.error("Could not record demo order:", error);
    } finally {
        button.disabled = cart.length === 0;
    }
});

function openCart() {
    document.getElementById("cartBackdrop").classList.remove("hidden");
    document.getElementById("cartPanel").classList.add("open");
    document.getElementById("cartPanel").setAttribute("aria-hidden", "false");
    document.body.classList.add("cart-open");
}

function closeCart() {
    document.getElementById("cartBackdrop").classList.add("hidden");
    document.getElementById("cartPanel").classList.remove("open");
    document.getElementById("cartPanel").setAttribute("aria-hidden", "true");
    document.body.classList.remove("cart-open");
}

document.getElementById("cartButton").addEventListener("click", function () {
    openCart();
});
document.getElementById("closeCart").addEventListener("click", function () {
    closeCart();
});
document.getElementById("cartBackdrop").addEventListener("click", closeCart);

const navLinks = document.getElementById("navLinks");
document.getElementById("menuButton").addEventListener("click", function () {
    navLinks.classList.toggle("open");
    const isOpen = navLinks.classList.contains("open");
    document.getElementById("menuButton").setAttribute("aria-expanded", isOpen ? "true" : "false");
});
navLinks.addEventListener("click", function () {
    navLinks.classList.remove("open");
    document.getElementById("menuButton").setAttribute("aria-expanded", "false");
});

// ===== 8. Start the app =====
async function startApp() {
    await loadFromDatabase();
    displayCategories();
    displayProducts();
    displayCart();
}

startApp();
