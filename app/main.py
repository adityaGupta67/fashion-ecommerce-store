from fastapi import FastAPI
from app.routers.categories import router as category_router
from app.routers.products import router as product_router
from app.routers.product_variants import router as variant_router
from app.routers.auth import router as auth_router
from app.routers.cart import router as cart_router
from app.routers.orders import router as order_router
from app.routers.wishlist import router as wishlist_router
from app.routers.reviews import router as reviews_router
from app.routers.size_recommendations import router as size_recommendation_router
from app.routers import payment
from fastapi.middleware.cors import CORSMiddleware



app = FastAPI(
    title="Fashion Store API",
    description="Backend API for a fashion e-commerce store",
    version="1.0.0"
)

app.include_router(
    category_router,
    prefix="/categories",
    tags=["Categories"]
)
app.include_router(
    product_router,
    prefix="/products",
    tags=["Products"]
)
app.include_router(
    variant_router,
    prefix="/product-variants",
    tags=["Product Variants"]
)
app.include_router(
    auth_router,
    prefix="/auth",
    tags=["Authentication"]
)
app.include_router(
    cart_router,
    prefix="/cart",
    tags=["Cart"]
)

app.include_router(
    order_router,
    prefix="/orders",
    tags=["Orders"]
)

app.include_router(
    wishlist_router,
    prefix="/wishlist",
    tags=["Wishlist"]
)

app.include_router(
    reviews_router,
    prefix="/reviews",
    tags=["Reviews"]
)
app.include_router(
    size_recommendation_router,
    prefix="/size-recommendations",
    tags=["Size Recommendations"]
)
app.include_router(
    payment.router, 
    prefix="/payments", 
    tags=["Payments"]
    
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



@app.get("/")
async def root():
    return {"message": "Welcome to Fashion Store API"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}