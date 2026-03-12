from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
from datetime import datetime, timedelta
from bson import ObjectId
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
JWT_EXPIRATION_HOURS = 720  # 30 days

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Helper function to serialize MongoDB documents
def serialize_doc(doc):
    if doc is None:
        return None
    if isinstance(doc, list):
        return [serialize_doc(d) for d in doc]
    if isinstance(doc, dict):
        doc['id'] = str(doc.get('_id', ''))
        if '_id' in doc:
            del doc['_id']
        return doc
    return doc

# ==================== Models ====================

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str  # "admin" or "sales"
    active: bool = True

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    active: Optional[bool] = None

class PasswordReset(BaseModel):
    new_password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    active: bool

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class LoginResponse(BaseModel):
    token: str
    user: UserResponse

class QueryCreate(BaseModel):
    client_brand_name: str
    client_poc: str
    client_phone: Optional[str] = None
    client_email: Optional[str] = None
    talent_requested: str
    category: Optional[str] = None
    budget: Optional[str] = None
    deal_type: Optional[str] = None
    deliverables: Optional[str] = None
    notes: Optional[str] = None

class QueryUpdate(BaseModel):
    client_brand_name: Optional[str] = None
    client_poc: Optional[str] = None
    client_phone: Optional[str] = None
    client_email: Optional[str] = None
    talent_requested: Optional[str] = None
    category: Optional[str] = None
    budget: Optional[str] = None
    deal_type: Optional[str] = None
    deliverables: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = None
    closed_lost_reason: Optional[str] = None
    closed_lost_date: Optional[datetime] = None

class QueryResponse(BaseModel):
    id: str
    client_brand_name: str
    client_poc: str
    client_phone: Optional[str] = None
    client_email: Optional[str] = None
    talent_requested: str
    exceed_poc_user_id: str
    exceed_poc_name: Optional[str] = None
    status: str
    category: Optional[str] = None
    budget: Optional[str] = None
    deal_type: Optional[str] = None
    deliverables: Optional[str] = None
    notes: Optional[str] = None
    closed_lost_reason: Optional[str] = None
    closed_lost_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class StatsResponse(BaseModel):
    new: int
    ongoing: int
    closed_won: int
    closed_lost: int
    follow_up: int

# ==================== Auth Utilities ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str, email: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'role': role,
        'exp': datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_jwt_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = decode_jwt_token(token)
    user = await db.users.find_one({'_id': ObjectId(payload['user_id'])})
    if not user or not user.get('active', True):
        raise HTTPException(status_code=401, detail="User not found or inactive")
    return serialize_doc(user)

async def get_admin_user(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ==================== Startup: Seed Admin ====================

@app.on_event("startup")
async def startup_db():
    # Create default admin if not exists
    admin_email = "nayan@lap-ventures.com"
    existing_admin = await db.users.find_one({"email": admin_email})
    if not existing_admin:
        admin_user = {
            "name": "Nayan",
            "email": admin_email,
            "password_hash": hash_password("admin123"),
            "role": "admin",
            "active": True
        }
        await db.users.insert_one(admin_user)
        logger.info(f"Default admin created: {admin_email}")
    
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.queries.create_index("sales_poc_user_id")
    await db.queries.create_index("status")
    logger.info("Database indexes created")

# ==================== Auth Routes ====================

@api_router.post("/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    user = await db.users.find_one({"email": request.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(request.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not user.get('active', True):
        raise HTTPException(status_code=401, detail="User account is inactive")
    
    token = create_jwt_token(str(user['_id']), user['email'], user['role'])
    user_response = UserResponse(
        id=str(user['_id']),
        name=user['name'],
        email=user['email'],
        role=user['role'],
        active=user.get('active', True)
    )
    return LoginResponse(token=token, user=user_response)

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

# ==================== User Routes (Admin Only) ====================

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(role: Optional[str] = None, admin: dict = Depends(get_admin_user)):
    query = {}
    if role:
        query['role'] = role
    users = await db.users.find(query).to_list(1000)
    return [UserResponse(**serialize_doc(user)) for user in users]

@api_router.post("/users", response_model=UserResponse)
async def create_user(user_data: UserCreate, admin: dict = Depends(get_admin_user)):
    # Check if email already exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    user_dict = user_data.dict()
    user_dict['password_hash'] = hash_password(user_dict.pop('password'))
    
    result = await db.users.insert_one(user_dict)
    user = await db.users.find_one({'_id': result.inserted_id})
    return UserResponse(**serialize_doc(user))

@api_router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(user_id: str, user_data: UserUpdate, admin: dict = Depends(get_admin_user)):
    update_dict = {k: v for k, v in user_data.dict().items() if v is not None}
    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    # Check email uniqueness if updating email
    if 'email' in update_dict:
        existing = await db.users.find_one({"email": update_dict['email'], "_id": {"$ne": ObjectId(user_id)}})
        if existing:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    result = await db.users.update_one(
        {'_id': ObjectId(user_id)},
        {'$set': update_dict}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    user = await db.users.find_one({'_id': ObjectId(user_id)})
    return UserResponse(**serialize_doc(user))

@api_router.put("/users/{user_id}/password")
async def reset_user_password(user_id: str, password_data: PasswordReset, admin: dict = Depends(get_admin_user)):
    new_hash = hash_password(password_data.new_password)
    result = await db.users.update_one(
        {'_id': ObjectId(user_id)},
        {'$set': {'password_hash': new_hash}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Password updated successfully"}

@api_router.put("/users/{user_id}/toggle-active")
async def toggle_user_active(user_id: str, admin: dict = Depends(get_admin_user)):
    user = await db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    new_status = not user.get('active', True)
    await db.users.update_one(
        {'_id': ObjectId(user_id)},
        {'$set': {'active': new_status}}
    )
    return {"message": f"User {'activated' if new_status else 'deactivated'} successfully", "active": new_status}

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, admin: dict = Depends(get_admin_user)):
    # Prevent deleting yourself
    if user_id == admin['id']:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    result = await db.users.delete_one({'_id': ObjectId(user_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted successfully"}

# ==================== Query Routes ====================

@api_router.get("/queries/stats", response_model=StatsResponse)
async def get_query_stats(exceed_poc_user_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    # Build query based on role
    query = {}
    if current_user['role'] == 'sales':
        query['exceed_poc_user_id'] = current_user['id']
    elif exceed_poc_user_id:
        query['exceed_poc_user_id'] = exceed_poc_user_id
    
    # Get all queries
    queries = await db.queries.find(query).to_list(10000)
    
    # Calculate stats including follow_up logic
    stats = {'new': 0, 'ongoing': 0, 'closed_won': 0, 'closed_lost': 0, 'follow_up': 0}
    now = datetime.utcnow()
    
    for q in queries:
        status = q.get('status', 'new')
        
        # Check if closed_lost should move to follow_up (30 days after closed_lost_date)
        if status == 'closed_lost':
            closed_lost_date = q.get('closed_lost_date')
            if closed_lost_date:
                days_since_closed = (now - closed_lost_date).days
                if days_since_closed >= 30:
                    # Automatically update to follow_up
                    await db.queries.update_one(
                        {'_id': q['_id']},
                        {'$set': {'status': 'follow_up', 'updated_at': now}}
                    )
                    stats['follow_up'] += 1
                else:
                    stats['closed_lost'] += 1
            else:
                stats['closed_lost'] += 1
        elif status in stats:
            stats[status] += 1
    
    return StatsResponse(**stats)

@api_router.get("/queries", response_model=List[QueryResponse])
async def get_queries(
    status: Optional[str] = None,
    talent: Optional[str] = None,
    exceed_poc_user_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    # Build query with access control
    query = {}
    if current_user['role'] == 'sales':
        query['$or'] = [
            {'exceed_poc_user_id': current_user['id']},
            {'sales_poc_user_id': current_user['id']}  # Backward compatibility
        ]
    elif exceed_poc_user_id:
        query['$or'] = [
            {'exceed_poc_user_id': exceed_poc_user_id},
            {'sales_poc_user_id': exceed_poc_user_id}  # Backward compatibility
        ]
    
    if status:
        query['status'] = status
    if talent:
        query['talent_requested'] = {'$regex': talent, '$options': 'i'}
    
    queries = await db.queries.find(query).sort('created_at', -1).to_list(1000)
    
    # Batch fetch all user names to avoid N+1 queries
    user_ids = list(set(
        q.get('exceed_poc_user_id') or q.get('sales_poc_user_id')
        for q in queries
        if q.get('exceed_poc_user_id') or q.get('sales_poc_user_id')
    ))
    users = await db.users.find({'_id': {'$in': [ObjectId(uid) for uid in user_ids if uid]}}).to_list(1000)
    user_map = {str(u['_id']): u['name'] for u in users}
    
    # Enrich with exceed POC names and handle backward compatibility
    for q in queries:
        # Handle old field name
        poc_user_id = q.get('exceed_poc_user_id') or q.get('sales_poc_user_id')
        if poc_user_id:
            q['exceed_poc_name'] = user_map.get(poc_user_id, 'Unknown')
            q['exceed_poc_user_id'] = poc_user_id  # Ensure new field exists
        
        # Set defaults for new fields if missing
        q.setdefault('client_brand_name', q.get('brand_name', ''))
        q.setdefault('client_poc', q.get('poc_name', ''))
        q.setdefault('client_phone', q.get('poc_contact', ''))
        q.setdefault('client_email', '')
        q.setdefault('category', '')
        q.setdefault('deliverables', '')
    
    return [QueryResponse(**serialize_doc(q)) for q in queries]

@api_router.get("/queries/{query_id}", response_model=QueryResponse)
async def get_query(query_id: str, current_user: dict = Depends(get_current_user)):
    query = await db.queries.find_one({'_id': ObjectId(query_id)})
    if not query:
        raise HTTPException(status_code=404, detail="Query not found")
    
    # Handle backward compatibility
    poc_user_id = query.get('exceed_poc_user_id') or query.get('sales_poc_user_id')
    
    # Access control: sales can only view their own
    if current_user['role'] == 'sales' and poc_user_id != current_user['id']:
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    # Enrich with exceed POC name and set defaults for new fields
    if poc_user_id:
        user = await db.users.find_one({'_id': ObjectId(poc_user_id)})
        query['exceed_poc_name'] = user['name'] if user else 'Unknown'
        query['exceed_poc_user_id'] = poc_user_id
    
    query.setdefault('client_brand_name', query.get('brand_name', ''))
    query.setdefault('client_poc', query.get('poc_name', ''))
    query.setdefault('client_phone', query.get('poc_contact', ''))
    query.setdefault('client_email', '')
    query.setdefault('category', '')
    query.setdefault('deliverables', '')
    
    return QueryResponse(**serialize_doc(query))

@api_router.post("/queries", response_model=QueryResponse)
async def create_query(query_data: QueryCreate, current_user: dict = Depends(get_current_user)):
    # Check for duplicate client/brand name
    if query_data.client_brand_name:
        existing = await db.queries.find_one({
            'client_brand_name': {'$regex': f'^{query_data.client_brand_name}$', '$options': 'i'}
        })
        if existing:
            # Get the POC name for the existing query
            existing_user = await db.users.find_one({'_id': ObjectId(existing['exceed_poc_user_id'])})
            existing_poc_name = existing_user['name'] if existing_user else 'Unknown'
            raise HTTPException(
                status_code=409, 
                detail=f"A query for '{query_data.client_brand_name}' already exists with {existing_poc_name}"
            )
    
    query_dict = query_data.dict()
    query_dict['exceed_poc_user_id'] = current_user['id']
    query_dict['status'] = 'new'
    query_dict['created_at'] = datetime.utcnow()
    query_dict['updated_at'] = datetime.utcnow()
    
    result = await db.queries.insert_one(query_dict)
    query = await db.queries.find_one({'_id': result.inserted_id})
    
    # Enrich with exceed POC name
    query['exceed_poc_name'] = current_user['name']
    
    return QueryResponse(**serialize_doc(query))

@api_router.put("/queries/{query_id}", response_model=QueryResponse)
async def update_query(query_id: str, query_data: QueryUpdate, current_user: dict = Depends(get_current_user)):
    query = await db.queries.find_one({'_id': ObjectId(query_id)})
    if not query:
        raise HTTPException(status_code=404, detail="Query not found")
    
    # Access control: sales can only update their own
    if current_user['role'] == 'sales' and query['exceed_poc_user_id'] != current_user['id']:
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    update_dict = {k: v for k, v in query_data.dict().items() if v is not None}
    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    update_dict['updated_at'] = datetime.utcnow()
    
    # If status is changing to closed_lost, set closed_lost_date
    if 'status' in update_dict and update_dict['status'] == 'closed_lost':
        if query.get('status') != 'closed_lost':  # Only set date if transitioning to closed_lost
            update_dict['closed_lost_date'] = datetime.utcnow()
    
    await db.queries.update_one(
        {'_id': ObjectId(query_id)},
        {'$set': update_dict}
    )
    
    updated_query = await db.queries.find_one({'_id': ObjectId(query_id)})
    
    # Enrich with exceed POC name
    user = await db.users.find_one({'_id': ObjectId(updated_query['exceed_poc_user_id'])})
    updated_query['exceed_poc_name'] = user['name'] if user else 'Unknown'
    
    return QueryResponse(**serialize_doc(updated_query))

@api_router.delete("/queries/{query_id}")
async def delete_query(query_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.queries.delete_one({'_id': ObjectId(query_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Query not found")
    return {"message": "Query deleted successfully"}

@api_router.get("/queries/export/csv")
async def export_queries_csv(admin: dict = Depends(get_admin_user)):
    from fastapi.responses import StreamingResponse
    import csv
    import io
    
    # Get all queries
    queries = await db.queries.find().sort('created_at', -1).to_list(10000)
    
    # Batch fetch all user names to avoid N+1 queries
    user_ids = list(set(
        q.get('exceed_poc_user_id') or q.get('sales_poc_user_id')
        for q in queries
        if q.get('exceed_poc_user_id') or q.get('sales_poc_user_id')
    ))
    users = await db.users.find({'_id': {'$in': [ObjectId(uid) for uid in user_ids if uid]}}).to_list(10000)
    user_map = {str(u['_id']): u['name'] for u in users}
    
    # Enrich with Exceed POC names
    for q in queries:
        poc_user_id = q.get('exceed_poc_user_id') or q.get('sales_poc_user_id')
        q['exceed_poc_name'] = user_map.get(poc_user_id, 'Unknown') if poc_user_id else 'Unknown'
    
    # Create CSV in memory
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write headers
    headers = [
        'ID', 'Client/Brand Name', 'Category', 'Client POC', 'Client Phone', 
        'Client Email', 'Talent Requested', 'Exceed POC', 'Status', 
        'Budget', 'Deal Type', 'Deliverables', 'Notes', 'Closed Lost Reason',
        'Created Date', 'Updated Date', 'Closed Lost Date'
    ]
    writer.writerow(headers)
    
    # Write data rows
    for q in queries:
        row = [
            str(q.get('_id', '')),
            q.get('client_brand_name', ''),
            q.get('category', ''),
            q.get('client_poc', ''),
            q.get('client_phone', ''),
            q.get('client_email', ''),
            q.get('talent_requested', ''),
            q.get('exceed_poc_name', ''),
            q.get('status', ''),
            q.get('budget', ''),
            q.get('deal_type', ''),
            q.get('deliverables', ''),
            q.get('notes', ''),
            q.get('closed_lost_reason', ''),
            q.get('created_at', '').isoformat() if q.get('created_at') else '',
            q.get('updated_at', '').isoformat() if q.get('updated_at') else '',
            q.get('closed_lost_date', '').isoformat() if q.get('closed_lost_date') else '',
        ]
        writer.writerow(row)
    
    # Prepare response
    output.seek(0)
    
    from datetime import datetime
    filename = f"queries_export_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

# ==================== App Setup ====================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
