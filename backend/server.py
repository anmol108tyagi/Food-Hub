from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# ============ MODELS ============

class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: EmailStr
    created_at: str

class MenuItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    description: str
    price: float
    category: str
    image: str
    available: bool = True

class CartItem(BaseModel):
    menu_item_id: str
    name: str
    price: float
    quantity: int
    image: str

class Cart(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    items: List[CartItem] = []
    total: float = 0.0

class AddToCart(BaseModel):
    menu_item_id: str
    quantity: int = 1

class OrderItem(BaseModel):
    menu_item_id: str
    name: str
    price: float
    quantity: int

class CreateOrder(BaseModel):
    items: List[OrderItem]
    delivery_address: str
    phone: str
    payment_method: str = "paypal"

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    items: List[OrderItem]
    total: float
    delivery_address: str
    phone: str
    status: str  # pending, preparing, out_for_delivery, delivered
    payment_status: str  # pending, completed, failed
    payment_method: str
    delivery_location: dict = {"lat": 40.7128, "lng": -74.0060}
    created_at: str
    updated_at: str

# ============ AUTH HELPERS ============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = decode_token(token)
    user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ============ AUTH ROUTES ============

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "name": user_data.name,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    token = create_token(user_id, user_data.email)
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "name": user_data.name,
            "email": user_data.email
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user['id'], user['email'])
    
    return {
        "token": token,
        "user": {
            "id": user['id'],
            "name": user['name'],
            "email": user['email']
        }
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user['id'],
        "name": current_user['name'],
        "email": current_user['email']
    }

# ============ MENU ROUTES ============

@api_router.get("/menu", response_model=List[MenuItem])
async def get_menu():
    items = await db.menu_items.find({"available": True}, {"_id": 0}).to_list(100)
    return items

@api_router.get("/menu/categories")
async def get_categories():
    categories = await db.menu_items.distinct("category")
    return {"categories": categories}

# ============ CART ROUTES ============

@api_router.get("/cart")
async def get_cart(current_user: dict = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": current_user['id']}, {"_id": 0})
    if not cart:
        return {"user_id": current_user['id'], "items": [], "total": 0.0}
    return cart

@api_router.post("/cart/add")
async def add_to_cart(item: AddToCart, current_user: dict = Depends(get_current_user)):
    # Get menu item
    menu_item = await db.menu_items.find_one({"id": item.menu_item_id}, {"_id": 0})
    if not menu_item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    
    # Get or create cart
    cart = await db.carts.find_one({"user_id": current_user['id']})
    
    if not cart:
        cart = {"user_id": current_user['id'], "items": []}
    
    # Check if item already in cart
    item_found = False
    for cart_item in cart['items']:
        if cart_item['menu_item_id'] == item.menu_item_id:
            cart_item['quantity'] += item.quantity
            item_found = True
            break
    
    if not item_found:
        cart['items'].append({
            "menu_item_id": menu_item['id'],
            "name": menu_item['name'],
            "price": menu_item['price'],
            "quantity": item.quantity,
            "image": menu_item['image']
        })
    
    # Calculate total
    cart['total'] = sum(item['price'] * item['quantity'] for item in cart['items'])
    
    await db.carts.update_one(
        {"user_id": current_user['id']},
        {"$set": cart},
        upsert=True
    )
    
    return cart

@api_router.delete("/cart/remove/{menu_item_id}")
async def remove_from_cart(menu_item_id: str, current_user: dict = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": current_user['id']})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    cart['items'] = [item for item in cart['items'] if item['menu_item_id'] != menu_item_id]
    cart['total'] = sum(item['price'] * item['quantity'] for item in cart['items'])
    
    await db.carts.update_one(
        {"user_id": current_user['id']},
        {"$set": cart}
    )
    
    return cart

@api_router.delete("/cart/clear")
async def clear_cart(current_user: dict = Depends(get_current_user)):
    await db.carts.delete_one({"user_id": current_user['id']})
    return {"message": "Cart cleared"}

# ============ ORDER ROUTES ============

@api_router.post("/orders")
async def create_order(order_data: CreateOrder, current_user: dict = Depends(get_current_user)):
    if not order_data.items:
        raise HTTPException(status_code=400, detail="Order must contain items")
    
    order_id = str(uuid.uuid4())
    total = sum(item.price * item.quantity for item in order_data.items)
    
    order_doc = {
        "id": order_id,
        "user_id": current_user['id'],
        "items": [item.model_dump() for item in order_data.items],
        "total": total,
        "delivery_address": order_data.delivery_address,
        "phone": order_data.phone,
        "status": "pending",
        "payment_status": "pending",
        "payment_method": order_data.payment_method,
        "delivery_location": {"lat": 40.7128, "lng": -74.0060},
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.orders.insert_one(order_doc)
    
    # Clear cart
    await db.carts.delete_one({"user_id": current_user['id']})
    
    return {"order_id": order_id, "message": "Order created successfully"}

@api_router.post("/orders/{order_id}/payment")
async def process_payment(order_id: str, current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": current_user['id']})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Mock payment processing (simulate PayPal)
    import random
    success = random.choice([True, True, True, False])  # 75% success rate
    
    if success:
        await db.orders.update_one(
            {"id": order_id},
            {"$set": {
                "payment_status": "completed",
                "status": "preparing",
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        return {"success": True, "message": "Payment successful"}
    else:
        await db.orders.update_one(
            {"id": order_id},
            {"$set": {
                "payment_status": "failed",
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        raise HTTPException(status_code=400, detail="Payment failed")

@api_router.get("/orders", response_model=List[Order])
async def get_orders(current_user: dict = Depends(get_current_user)):
    orders = await db.orders.find(
        {"user_id": current_user['id']},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return orders

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str, current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one(
        {"id": order_id, "user_id": current_user['id']},
        {"_id": 0}
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@api_router.get("/orders/{order_id}/track")
async def track_order(order_id: str, current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one(
        {"id": order_id, "user_id": current_user['id']},
        {"_id": 0}
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Mock delivery location updates
    import random
    base_lat = 40.7128
    base_lng = -74.0060
    
    status_map = {
        "pending": {"lat": base_lat, "lng": base_lng},
        "preparing": {"lat": base_lat + 0.001, "lng": base_lng + 0.001},
        "out_for_delivery": {"lat": base_lat + 0.005, "lng": base_lng + 0.005},
        "delivered": {"lat": base_lat + 0.01, "lng": base_lng + 0.01}
    }
    
    return {
        "order_id": order_id,
        "status": order['status'],
        "delivery_location": status_map.get(order['status'], {"lat": base_lat, "lng": base_lng}),
        "estimated_time": "30-45 minutes"
    }

# ============ SEED DATA ============

@api_router.post("/seed")
async def seed_data():
    # Check if data already exists
    count = await db.menu_items.count_documents({})
    if count > 0:
        return {"message": "Data already seeded"}
    
    menu_items = [
        {
            "id": str(uuid.uuid4()),
            "name": "Margherita Pizza",
            "description": "Classic pizza with tomato sauce, mozzarella, and fresh basil",
            "price": 12.99,
            "category": "Pizza",
            "image": "https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=400",
            "available": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Pepperoni Pizza",
            "description": "Loaded with pepperoni and extra cheese",
            "price": 14.99,
            "category": "Pizza",
            "image": "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400",
            "available": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Cheeseburger",
            "description": "Juicy beef patty with cheese, lettuce, and tomato",
            "price": 9.99,
            "category": "Burgers",
            "image": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400",
            "available": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Bacon Burger",
            "description": "Beef patty with crispy bacon and BBQ sauce",
            "price": 11.99,
            "category": "Burgers",
            "image": "https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400",
            "available": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Caesar Salad",
            "description": "Fresh romaine lettuce with Caesar dressing and croutons",
            "price": 8.99,
            "category": "Salads",
            "image": "https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400",
            "available": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Greek Salad",
            "description": "Fresh vegetables with feta cheese and olives",
            "price": 9.99,
            "category": "Salads",
            "image": "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400",
            "available": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Spaghetti Carbonara",
            "description": "Creamy pasta with bacon and parmesan",
            "price": 13.99,
            "category": "Pasta",
            "image": "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=400",
            "available": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Penne Arrabbiata",
            "description": "Spicy tomato sauce with penne pasta",
            "price": 11.99,
            "category": "Pasta",
            "image": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400",
            "available": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Chocolate Brownie",
            "description": "Rich chocolate brownie with vanilla ice cream",
            "price": 6.99,
            "category": "Desserts",
            "image": "https://images.unsplash.com/photo-1607920591413-4ec007e70023?w=400",
            "available": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Tiramisu",
            "description": "Classic Italian dessert with coffee and mascarpone",
            "price": 7.99,
            "category": "Desserts",
            "image": "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400",
            "available": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Coca Cola",
            "description": "Chilled soft drink",
            "price": 2.99,
            "category": "Beverages",
            "image": "https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400",
            "available": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Fresh Orange Juice",
            "description": "Freshly squeezed orange juice",
            "price": 4.99,
            "category": "Beverages",
            "image": "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400",
            "available": True
        }
    ]
    
    await db.menu_items.insert_many(menu_items)
    return {"message": f"Seeded {len(menu_items)} menu items"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()