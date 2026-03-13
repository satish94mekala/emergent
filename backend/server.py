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

# Constants
VALID_ROLES = ['admin', 'team_lead', 'sales']
VALID_TEAMS = [
    "Servicing Team",
    "Edgar's Team",
    "Mansi's Team",
    "Dhruv Thakkar's Team",
    "Harshil's Team",
    "Dinesh's Team",
]
VALID_STATUSES = ['new', 'ongoing', 'closed_won', 'closed_lost', 'follow_up']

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
    role: str  # "admin", "team_lead", or "sales"
    active: bool = True
    team_name: Optional[str] = None
    team_lead_user_id: Optional[str] = None

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    active: Optional[bool] = None
    team_name: Optional[str] = None
    team_lead_user_id: Optional[str] = None

class PasswordReset(BaseModel):
    new_password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    active: bool
    team_name: Optional[str] = None
    team_lead_user_id: Optional[str] = None
    team_lead_name: Optional[str] = None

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
    exceed_poc_team: Optional[str] = None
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

async def get_team_member_ids(team_name: str) -> List[str]:
    """Get all user IDs belonging to a specific team."""
    team_members = await db.users.find({'team_name': team_name}).to_list(1000)
    return [str(m['_id']) for m in team_members]

# ==================== Startup: Seed Users ====================

SEED_USERS = [
    # Admin
    {"name": "Nayan", "email": "nayan@lap-ventures.com", "password": "admin123", "role": "admin", "team_name": None, "team_lead_email": None},
    {"name": "Alok", "email": "alok@exceedworld.co.in", "password": "Alok@exceed", "role": "admin", "team_name": None, "team_lead_email": None},
    {"name": "Afsar Zaidi", "email": "afsar@exceedworld.co.in", "password": "Afsar@exceed", "role": "admin", "team_name": None, "team_lead_email": None},
    {"name": "Kamal Punwani", "email": "kamal@exceedworld.co.in", "password": "Kamal@exceed", "role": "admin", "team_name": None, "team_lead_email": None},
    
    # Servicing Team
    {"name": "Daisy Chaiwalla", "email": "daisy@exceedworld.co.in", "password": "daisy4832", "role": "team_lead", "team_name": "Servicing Team", "team_lead_email": "daisy@exceedworld.co.in"},
    {"name": "Naznin Avari", "email": "naznin@exceedworld.co.in", "password": "naznin7291", "role": "sales", "team_name": "Servicing Team", "team_lead_email": "daisy@exceedworld.co.in"},
    {"name": "Nabil Dalvi", "email": "nabil@exceedworld.co.in", "password": "nabil6148", "role": "sales", "team_name": "Servicing Team", "team_lead_email": "daisy@exceedworld.co.in"},
    {"name": "Kareena Dodeja", "email": "kareena@exceedworld.co.in", "password": "kareena3927", "role": "sales", "team_name": "Servicing Team", "team_lead_email": "daisy@exceedworld.co.in"},
    {"name": "Reejal Sunke", "email": "reejal@exceedworld.co.in", "password": "reejal8451", "role": "sales", "team_name": "Servicing Team", "team_lead_email": "daisy@exceedworld.co.in"},
    {"name": "Simran Bathija", "email": "simran@exceedworld.co.in", "password": "simran2106", "role": "sales", "team_name": "Servicing Team", "team_lead_email": "daisy@exceedworld.co.in"},
    {"name": "Heena Khemani", "email": "heena@exceedworld.co.in", "password": "heena5783", "role": "sales", "team_name": "Servicing Team", "team_lead_email": "daisy@exceedworld.co.in"},
    
    # Edgar's Team
    {"name": "Edgar Sakaria", "email": "edgar@exceedworld.co.in", "password": "edgar9462", "role": "team_lead", "team_name": "Edgar's Team", "team_lead_email": "edgar@exceedworld.co.in"},
    {"name": "Dhruv Oza", "email": "dhruv.o@exceedworld.co.in", "password": "dhruv3518", "role": "sales", "team_name": "Edgar's Team", "team_lead_email": "edgar@exceedworld.co.in"},
    {"name": "Mousumi Mohanty", "email": "mousumi@exceedworld.co.in", "password": "mousumi7024", "role": "sales", "team_name": "Edgar's Team", "team_lead_email": "edgar@exceedworld.co.in"},
    {"name": "Dev Makhija", "email": "dev@exceedworld.co.in", "password": "dev8643", "role": "sales", "team_name": "Edgar's Team", "team_lead_email": "edgar@exceedworld.co.in"},
    
    # Mansi's Team
    {"name": "Mansi Ganjawalla", "email": "mansi@exceedworld.co.in", "password": "mansi5197", "role": "team_lead", "team_name": "Mansi's Team", "team_lead_email": "mansi@exceedworld.co.in"},
    {"name": "Jaanvi Ramchandani Nagrani", "email": "jaanvi.rn@exceedworld.co.in", "password": "jaanvi2845", "role": "sales", "team_name": "Mansi's Team", "team_lead_email": "mansi@exceedworld.co.in"},
    {"name": "Muskaan Khan", "email": "muskaan@exceedworld.co.in", "password": "muskaan6931", "role": "sales", "team_name": "Mansi's Team", "team_lead_email": "mansi@exceedworld.co.in"},
    {"name": "Gayatri Khatavkar", "email": "gayatri@exceedworld.co.in", "password": "gayatri7426", "role": "sales", "team_name": "Mansi's Team", "team_lead_email": "mansi@exceedworld.co.in"},
    {"name": "Muskan Sinha", "email": "muskansinha@exceedworld.co.in", "password": "muskan1085", "role": "sales", "team_name": "Mansi's Team", "team_lead_email": "mansi@exceedworld.co.in"},
    
    # Dhruv Thakkar's Team
    {"name": "Dhruv Thakkar", "email": "dhruv@exceedworld.co.in", "password": "dhruv7729", "role": "team_lead", "team_name": "Dhruv Thakkar's Team", "team_lead_email": "dhruv@exceedworld.co.in"},
    {"name": "Sidhant Bhatia", "email": "sidhant@exceedworld.co.in", "password": "sidhant4360", "role": "sales", "team_name": "Dhruv Thakkar's Team", "team_lead_email": "dhruv@exceedworld.co.in"},
    
    # Harshil's Team
    {"name": "Harshil Bagdai", "email": "harshil@exceedworld.co.in", "password": "harshil6814", "role": "team_lead", "team_name": "Harshil's Team", "team_lead_email": "harshil@exceedworld.co.in"},
    
    # Dinesh's Team
    {"name": "Dinesh Kapoor", "email": "dinesh@exceedworld.co.in", "password": "dinesh9507", "role": "team_lead", "team_name": "Dinesh's Team", "team_lead_email": "dinesh@exceedworld.co.in"},
]

@app.on_event("startup")
async def startup_db():
    # Seed users
    for seed_user in SEED_USERS:
        existing = await db.users.find_one({"email": seed_user["email"]})
        if not existing:
            user_doc = {
                "name": seed_user["name"],
                "email": seed_user["email"],
                "password_hash": hash_password(seed_user["password"]),
                "role": seed_user["role"],
                "active": True,
                "team_name": seed_user["team_name"],
            }
            await db.users.insert_one(user_doc)
            logger.info(f"Seeded user: {seed_user['email']} ({seed_user['role']})")
        else:
            # Update existing users with team info if missing
            update_fields = {}
            if not existing.get('team_name') and seed_user['team_name']:
                update_fields['team_name'] = seed_user['team_name']
            if not existing.get('role') or existing.get('role') != seed_user['role']:
                update_fields['role'] = seed_user['role']
            if update_fields:
                await db.users.update_one({'_id': existing['_id']}, {'$set': update_fields})
                logger.info(f"Updated user: {seed_user['email']} with {update_fields}")
    
    # Second pass: set team_lead_user_id references
    for seed_user in SEED_USERS:
        if seed_user["team_lead_email"]:
            team_lead = await db.users.find_one({"email": seed_user["team_lead_email"]})
            user = await db.users.find_one({"email": seed_user["email"]})
            if team_lead and user:
                if str(user.get('team_lead_user_id', '')) != str(team_lead['_id']):
                    await db.users.update_one(
                        {'_id': user['_id']},
                        {'$set': {'team_lead_user_id': str(team_lead['_id'])}}
                    )
    
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.queries.create_index("exceed_poc_user_id")
    await db.queries.create_index("status")
    await db.queries.create_index("created_at")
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
    
    # Get team lead name if applicable
    team_lead_name = None
    if user.get('team_lead_user_id'):
        try:
            tl = await db.users.find_one({'_id': ObjectId(user['team_lead_user_id'])})
            team_lead_name = tl['name'] if tl else None
        except Exception:
            pass
    
    user_response = UserResponse(
        id=str(user['_id']),
        name=user['name'],
        email=user['email'],
        role=user['role'],
        active=user.get('active', True),
        team_name=user.get('team_name'),
        team_lead_user_id=user.get('team_lead_user_id'),
        team_lead_name=team_lead_name,
    )
    return LoginResponse(token=token, user=user_response)

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    team_lead_name = None
    if current_user.get('team_lead_user_id'):
        try:
            tl = await db.users.find_one({'_id': ObjectId(current_user['team_lead_user_id'])})
            team_lead_name = tl['name'] if tl else None
        except Exception:
            pass
    return UserResponse(
        id=current_user['id'],
        name=current_user['name'],
        email=current_user['email'],
        role=current_user['role'],
        active=current_user.get('active', True),
        team_name=current_user.get('team_name'),
        team_lead_user_id=current_user.get('team_lead_user_id'),
        team_lead_name=team_lead_name,
    )

# ==================== User Routes (Admin Only) ====================

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(
    role: Optional[str] = None,
    team_name: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    # Only admin can list users; team_lead can see their team
    if current_user['role'] not in ['admin', 'team_lead']:
        raise HTTPException(status_code=403, detail="Access denied")
    
    query = {}
    if current_user['role'] == 'team_lead':
        query['team_name'] = current_user.get('team_name')
    
    if role:
        query['role'] = role
    if team_name and current_user['role'] == 'admin':
        query['team_name'] = team_name
    
    users = await db.users.find(query).to_list(1000)
    
    # Batch fetch team lead names
    tl_ids = list(set(u.get('team_lead_user_id') for u in users if u.get('team_lead_user_id')))
    tl_users = await db.users.find({'_id': {'$in': [ObjectId(tid) for tid in tl_ids if tid]}}).to_list(100)
    tl_map = {str(tl['_id']): tl['name'] for tl in tl_users}
    
    result = []
    for user in users:
        doc = serialize_doc(user)
        tl_name = tl_map.get(doc.get('team_lead_user_id')) if doc.get('team_lead_user_id') else None
        result.append(UserResponse(
            id=doc['id'],
            name=doc['name'],
            email=doc['email'],
            role=doc['role'],
            active=doc.get('active', True),
            team_name=doc.get('team_name'),
            team_lead_user_id=doc.get('team_lead_user_id'),
            team_lead_name=tl_name,
        ))
    return result

@api_router.get("/teams")
async def get_teams(current_user: dict = Depends(get_current_user)):
    """Return list of valid teams."""
    return {"teams": VALID_TEAMS}

@api_router.get("/team-leads", response_model=List[UserResponse])
async def get_team_leads(current_user: dict = Depends(get_current_user)):
    """Return list of team lead users."""
    leads = await db.users.find({"role": "team_lead"}).to_list(100)
    return [UserResponse(
        id=str(l['_id']),
        name=l['name'],
        email=l['email'],
        role=l['role'],
        active=l.get('active', True),
        team_name=l.get('team_name'),
        team_lead_user_id=l.get('team_lead_user_id'),
    ) for l in leads]

@api_router.post("/users", response_model=UserResponse)
async def create_user(user_data: UserCreate, admin: dict = Depends(get_admin_user)):
    # Check if email already exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    if user_data.role not in VALID_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of: {VALID_ROLES}")
    
    user_dict = user_data.dict()
    user_dict['password_hash'] = hash_password(user_dict.pop('password'))
    
    result = await db.users.insert_one(user_dict)
    user = await db.users.find_one({'_id': result.inserted_id})
    doc = serialize_doc(user)
    
    tl_name = None
    if doc.get('team_lead_user_id'):
        try:
            tl = await db.users.find_one({'_id': ObjectId(doc['team_lead_user_id'])})
            tl_name = tl['name'] if tl else None
        except Exception:
            pass
    
    return UserResponse(
        id=doc['id'], name=doc['name'], email=doc['email'],
        role=doc['role'], active=doc.get('active', True),
        team_name=doc.get('team_name'),
        team_lead_user_id=doc.get('team_lead_user_id'),
        team_lead_name=tl_name,
    )

@api_router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(user_id: str, user_data: UserUpdate, admin: dict = Depends(get_admin_user)):
    update_dict = {k: v for k, v in user_data.dict().items() if v is not None}
    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    if 'role' in update_dict and update_dict['role'] not in VALID_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of: {VALID_ROLES}")
    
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
    doc = serialize_doc(user)
    
    tl_name = None
    if doc.get('team_lead_user_id'):
        try:
            tl = await db.users.find_one({'_id': ObjectId(doc['team_lead_user_id'])})
            tl_name = tl['name'] if tl else None
        except Exception:
            pass
    
    return UserResponse(
        id=doc['id'], name=doc['name'], email=doc['email'],
        role=doc['role'], active=doc.get('active', True),
        team_name=doc.get('team_name'),
        team_lead_user_id=doc.get('team_lead_user_id'),
        team_lead_name=tl_name,
    )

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
    if user_id == admin['id']:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    result = await db.users.delete_one({'_id': ObjectId(user_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted successfully"}

# ==================== Query Routes ====================

async def build_access_query(current_user: dict, extra_filters: dict = None) -> dict:
    """Build a MongoDB query dict respecting role-based access."""
    query = extra_filters or {}
    
    if current_user['role'] == 'sales':
        # Sales: only their own queries
        query['exceed_poc_user_id'] = current_user['id']
    elif current_user['role'] == 'team_lead':
        # Team Lead: queries from their entire team
        team_name = current_user.get('team_name')
        if team_name:
            team_member_ids = await get_team_member_ids(team_name)
            query['exceed_poc_user_id'] = {'$in': team_member_ids}
        else:
            query['exceed_poc_user_id'] = current_user['id']
    # Admin: no restriction (sees all)
    
    return query

@api_router.get("/queries/stats", response_model=StatsResponse)
async def get_query_stats(
    exceed_poc_user_id: Optional[str] = None,
    team_name: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    # Build base access query
    base_query = await build_access_query(current_user)
    
    # Admin-specific filters
    if current_user['role'] == 'admin':
        if team_name:
            team_member_ids = await get_team_member_ids(team_name)
            base_query['exceed_poc_user_id'] = {'$in': team_member_ids}
        elif exceed_poc_user_id:
            base_query['exceed_poc_user_id'] = exceed_poc_user_id
    elif current_user['role'] == 'team_lead' and exceed_poc_user_id:
        # Team lead filtering by specific member within their team
        team_name_tl = current_user.get('team_name')
        if team_name_tl:
            team_member_ids = await get_team_member_ids(team_name_tl)
            if exceed_poc_user_id in team_member_ids:
                base_query['exceed_poc_user_id'] = exceed_poc_user_id
    
    queries = await db.queries.find(base_query).to_list(10000)
    
    stats = {'new': 0, 'ongoing': 0, 'closed_won': 0, 'closed_lost': 0, 'follow_up': 0}
    now = datetime.utcnow()
    
    for q in queries:
        q_status = q.get('status', 'new')
        
        if q_status == 'closed_lost':
            closed_lost_date = q.get('closed_lost_date')
            if closed_lost_date:
                days_since_closed = (now - closed_lost_date).days
                if days_since_closed >= 30:
                    await db.queries.update_one(
                        {'_id': q['_id']},
                        {'$set': {'status': 'follow_up', 'updated_at': now}}
                    )
                    stats['follow_up'] += 1
                else:
                    stats['closed_lost'] += 1
            else:
                stats['closed_lost'] += 1
        elif q_status in stats:
            stats[q_status] += 1
    
    return StatsResponse(**stats)

@api_router.get("/queries/export/csv")
async def export_queries_csv(
    team_name: Optional[str] = None,
    admin: dict = Depends(get_admin_user)
):
    from fastapi.responses import StreamingResponse
    import csv
    import io
    
    query = {}
    if team_name:
        team_member_ids = await get_team_member_ids(team_name)
        query['exceed_poc_user_id'] = {'$in': team_member_ids}
    
    queries = await db.queries.find(query).sort('created_at', -1).to_list(10000)
    
    # Batch fetch users
    user_ids = list(set(
        q.get('exceed_poc_user_id') for q in queries if q.get('exceed_poc_user_id')
    ))
    users = await db.users.find({'_id': {'$in': [ObjectId(uid) for uid in user_ids if uid]}}).to_list(10000)
    user_map = {str(u['_id']): u for u in users}
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    headers = [
        'ID', 'Client/Brand Name', 'Category', 'Client POC', 'Client Phone',
        'Client Email', 'Talent Requested', 'Exceed POC', 'Team', 'Status',
        'Budget', 'Deal Type', 'Deliverables', 'Notes', 'Closed Lost Reason',
        'Created Date', 'Updated Date', 'Closed Lost Date'
    ]
    writer.writerow(headers)
    
    for q in queries:
        poc_user = user_map.get(q.get('exceed_poc_user_id'))
        row = [
            str(q.get('_id', '')),
            q.get('client_brand_name', ''),
            q.get('category', ''),
            q.get('client_poc', ''),
            q.get('client_phone', ''),
            q.get('client_email', ''),
            q.get('talent_requested', ''),
            poc_user['name'] if poc_user else 'Unknown',
            poc_user.get('team_name', '') if poc_user else '',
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
    
    output.seek(0)
    filename = f"queries_export_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@api_router.get("/queries", response_model=List[QueryResponse])
async def get_queries(
    status: Optional[str] = None,
    talent: Optional[str] = None,
    exceed_poc_user_id: Optional[str] = None,
    team_name: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    # Build access-controlled query
    query = await build_access_query(current_user)
    
    # Admin-specific filters
    if current_user['role'] == 'admin':
        if team_name:
            team_member_ids = await get_team_member_ids(team_name)
            query['exceed_poc_user_id'] = {'$in': team_member_ids}
        elif exceed_poc_user_id:
            query['exceed_poc_user_id'] = exceed_poc_user_id
    elif current_user['role'] == 'team_lead' and exceed_poc_user_id:
        # Team lead filtering by specific member
        team_name_tl = current_user.get('team_name')
        if team_name_tl:
            team_member_ids = await get_team_member_ids(team_name_tl)
            if exceed_poc_user_id in team_member_ids:
                query['exceed_poc_user_id'] = exceed_poc_user_id
    
    if status:
        query['status'] = status
    if talent:
        query['talent_requested'] = {'$regex': talent, '$options': 'i'}
    
    queries = await db.queries.find(query).sort('created_at', -1).to_list(1000)
    
    # Batch fetch users
    user_ids = list(set(
        q.get('exceed_poc_user_id') for q in queries if q.get('exceed_poc_user_id')
    ))
    users_list = await db.users.find({'_id': {'$in': [ObjectId(uid) for uid in user_ids if uid]}}).to_list(1000)
    user_map = {str(u['_id']): u for u in users_list}
    
    for q in queries:
        poc_user_id = q.get('exceed_poc_user_id')
        poc_user = user_map.get(poc_user_id) if poc_user_id else None
        q['exceed_poc_name'] = poc_user['name'] if poc_user else 'Unknown'
        q['exceed_poc_team'] = poc_user.get('team_name', '') if poc_user else ''
        
        # Set defaults for backward compat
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
    
    poc_user_id = query.get('exceed_poc_user_id')
    
    # Access control
    if current_user['role'] == 'sales' and poc_user_id != current_user['id']:
        raise HTTPException(status_code=403, detail="Unauthorized")
    elif current_user['role'] == 'team_lead':
        team_name = current_user.get('team_name')
        if team_name:
            team_member_ids = await get_team_member_ids(team_name)
            if poc_user_id not in team_member_ids:
                raise HTTPException(status_code=403, detail="Unauthorized")
        else:
            if poc_user_id != current_user['id']:
                raise HTTPException(status_code=403, detail="Unauthorized")
    
    # Enrich
    if poc_user_id:
        user = await db.users.find_one({'_id': ObjectId(poc_user_id)})
        query['exceed_poc_name'] = user['name'] if user else 'Unknown'
        query['exceed_poc_team'] = user.get('team_name', '') if user else ''
    
    query.setdefault('client_brand_name', query.get('brand_name', ''))
    query.setdefault('client_poc', query.get('poc_name', ''))
    query.setdefault('client_phone', query.get('poc_contact', ''))
    query.setdefault('client_email', '')
    query.setdefault('category', '')
    query.setdefault('deliverables', '')
    
    return QueryResponse(**serialize_doc(query))

@api_router.post("/queries", response_model=QueryResponse)
async def create_query(query_data: QueryCreate, current_user: dict = Depends(get_current_user)):
    # Only sales and team_lead can create queries (for themselves)
    if current_user['role'] not in ['sales', 'team_lead', 'admin']:
        raise HTTPException(status_code=403, detail="You cannot create queries")
    
    # Check for duplicate
    if query_data.client_brand_name:
        existing = await db.queries.find_one({
            'client_brand_name': {'$regex': f'^{query_data.client_brand_name}$', '$options': 'i'}
        })
        if existing:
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
    query['exceed_poc_name'] = current_user['name']
    query['exceed_poc_team'] = current_user.get('team_name', '')
    
    return QueryResponse(**serialize_doc(query))

@api_router.put("/queries/{query_id}", response_model=QueryResponse)
async def update_query(query_id: str, query_data: QueryUpdate, current_user: dict = Depends(get_current_user)):
    query = await db.queries.find_one({'_id': ObjectId(query_id)})
    if not query:
        raise HTTPException(status_code=404, detail="Query not found")
    
    poc_user_id = query.get('exceed_poc_user_id')
    
    # Access control
    if current_user['role'] == 'sales' and poc_user_id != current_user['id']:
        raise HTTPException(status_code=403, detail="Unauthorized")
    elif current_user['role'] == 'team_lead':
        team_name = current_user.get('team_name')
        if team_name:
            team_member_ids = await get_team_member_ids(team_name)
            if poc_user_id not in team_member_ids:
                raise HTTPException(status_code=403, detail="Unauthorized")
        else:
            if poc_user_id != current_user['id']:
                raise HTTPException(status_code=403, detail="Unauthorized")
    
    update_dict = {k: v for k, v in query_data.dict().items() if v is not None}
    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    update_dict['updated_at'] = datetime.utcnow()
    
    if 'status' in update_dict and update_dict['status'] == 'closed_lost':
        if query.get('status') != 'closed_lost':
            update_dict['closed_lost_date'] = datetime.utcnow()
    
    await db.queries.update_one(
        {'_id': ObjectId(query_id)},
        {'$set': update_dict}
    )
    
    updated_query = await db.queries.find_one({'_id': ObjectId(query_id)})
    user = await db.users.find_one({'_id': ObjectId(updated_query['exceed_poc_user_id'])})
    updated_query['exceed_poc_name'] = user['name'] if user else 'Unknown'
    updated_query['exceed_poc_team'] = user.get('team_name', '') if user else ''
    
    return QueryResponse(**serialize_doc(updated_query))

@api_router.delete("/queries/{query_id}")
async def delete_query(query_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.queries.delete_one({'_id': ObjectId(query_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Query not found")
    return {"message": "Query deleted successfully"}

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
