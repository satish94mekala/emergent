# Sales Query Tracker - Mobile App

**Exceed Entertainment / LAP Ventures**

A mobile-only internal app for tracking celebrity/influencer sales queries with strict role-based access control.

---

## 📱 App Overview

This is a **mobile-first application** (Android + iOS) built with:
- **Frontend:** Expo (React Native) with TypeScript
- **Backend:** FastAPI (Python)
- **Database:** MongoDB
- **Authentication:** JWT with expo-secure-store

---

## 🎯 Key Features

### Two User Roles:
1. **SALES** - Can only view and manage their own queries
2. **ADMIN** - Full access to all queries and user management

### Sales Pipeline:
```
NEW → ONGOING → CLOSED WON / CLOSED LOST
```

### Minimal Data Entry:
Adding a new query takes **< 10 seconds** with only 4 required fields.

---

## 🔐 Default Admin Account

**Email:** `nayan@lap-ventures.com`  
**Password:** `admin123`

⚠️ **Important:** Change the password after first login in production!

---

## 📊 Data Models

### Users Collection
```javascript
{
  _id: ObjectId,
  name: String,
  email: String (unique),
  password_hash: String,
  role: "admin" | "sales",
  active: Boolean
}
```

### Queries Collection
```javascript
{
  _id: ObjectId,
  brand_name: String (required),
  poc_name: String (required),
  poc_contact: String (required),
  talent_requested: String (required),
  sales_poc_user_id: String (required),
  status: "new" | "ongoing" | "closed_won" | "closed_lost",
  budget: String (optional),
  deal_type: String (optional),
  notes: String (optional),
  closed_lost_reason: String (optional),
  created_at: DateTime,
  updated_at: DateTime
}
```

---

## 🔒 Security Features

### Row-Level Security (CRITICAL)
- **Sales users** can ONLY access queries where `sales_poc_user_id` matches their user ID
- **Admin users** can access ALL queries
- Backend enforces access control at the API level
- Frontend also respects role-based routing

### Authentication
- JWT tokens stored securely using **expo-secure-store**
- Tokens expire after 30 days (configurable)
- Passwords hashed with **bcrypt**

---

## 🎨 User Interface

### SALES User Screens:
1. **Dashboard** - 4 counters (New, Ongoing, Closed Won, Closed Lost)
2. **My Queries** - List with status & talent filters
3. **Add Query** - Minimal form (4 required fields)
4. **Query Detail** - One-tap status updates
5. **Profile** - View user info & logout

### ADMIN User Screens:
1. **Dashboard** - Overall counters + Sales POC filter
2. **All Queries** - List with Sales POC & status filters
3. **Query Detail** - View, edit, delete any query
4. **User Management** - Create, edit, activate/deactivate users
5. **Profile** - View admin info & logout

---

## 🚀 API Endpoints

### Authentication
- `POST /api/auth/login` - Login with email/password
- `GET /api/auth/me` - Get current user info

### Users (Admin Only)
- `GET /api/users` - List all users (with optional role filter)
- `POST /api/users` - Create new user
- `PUT /api/users/{id}` - Update user details
- `PUT /api/users/{id}/password` - Reset user password
- `PUT /api/users/{id}/toggle-active` - Activate/Deactivate user
- `DELETE /api/users/{id}` - Delete user

### Queries
- `GET /api/queries` - List queries (filtered by role)
- `GET /api/queries/{id}` - Get query details (with access control)
- `POST /api/queries` - Create new query
- `PUT /api/queries/{id}` - Update query (with access control)
- `DELETE /api/queries/{id}` - Delete query (admin only)
- `GET /api/queries/stats` - Get dashboard counters (with optional filter)

---

## 🛠️ Development Setup

### Backend
```bash
cd /app/backend
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Frontend
```bash
cd /app/frontend
yarn install
yarn start
```

### Environment Variables

**Backend (.env):**
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=test_database
JWT_SECRET=your-secret-key-change-in-production
```

**Frontend (.env):**
```
EXPO_PUBLIC_BACKEND_URL=https://your-domain.com
```

---

## 📱 Running on Device

### Expo Go (Development)
1. Install Expo Go on your mobile device
2. Scan the QR code displayed when running `yarn start`

### Production Build
```bash
# iOS
eas build --platform ios

# Android
eas build --platform android
```

---

## 🔄 Workflow Example

### Sales User:
1. Login → Auto-routed to Sales Dashboard
2. View dashboard counters (only their queries)
3. Click "Add Query" tab
4. Fill in 4 required fields + optional fields
5. Submit (creates query with status "new")
6. Query appears in "My Queries" list
7. Click query to view details
8. Tap "Move to Ongoing" button
9. Later, tap "Mark as Closed Won" or "Mark as Closed Lost"

### Admin User:
1. Login → Auto-routed to Admin Dashboard
2. View overall dashboard or filter by Sales POC
3. Browse all queries with filters
4. Click any query to view/edit/delete
5. Go to "Users" tab to manage sales team
6. Create new sales users
7. Reset passwords or deactivate users as needed

---

## 🎯 Design Principles

1. **Minimal Friction** - < 10 seconds to add a query
2. **Mobile-First** - Touch-friendly UI with 44x44 touch targets
3. **Role-Based** - Strict access control at API level
4. **Lightweight** - Not a complex CRM, just query tracking
5. **Fast** - One-tap status updates, no unnecessary steps

---

## 🔧 Technical Architecture

### Authentication Flow:
```
1. User enters email/password
2. Backend validates credentials
3. Backend generates JWT token
4. Frontend stores token in SecureStore
5. All API requests include token in Authorization header
6. Backend validates token on each request
7. Backend checks user role and applies access control
```

### Row-Level Security:
```python
# Sales user query endpoint
if current_user['role'] == 'sales':
    query['sales_poc_user_id'] = current_user['id']

# Admin can filter by any sales POC or view all
elif sales_poc_user_id:
    query['sales_poc_user_id'] = sales_poc_user_id
```

---

## 📝 Testing

### Backend Tests
Tests cover:
- Authentication (login, token validation)
- User management (CRUD operations)
- Query CRUD with row-level security
- Dashboard statistics
- Access control enforcement

### Manual Testing Checklist
- [ ] Admin can login
- [ ] Admin can create sales users
- [ ] Sales user can login
- [ ] Sales user can create queries
- [ ] Sales user CANNOT see other users' queries
- [ ] Sales user can update their own query status
- [ ] Admin can see all queries
- [ ] Admin can filter by Sales POC
- [ ] Admin can edit/delete any query
- [ ] Token persistence works (close/reopen app)
- [ ] Logout clears secure storage

---

## 🚨 Security Notes

1. **Change Default Admin Password** - The default password is for initial setup only
2. **Use HTTPS in Production** - Always use secure connections
3. **Rotate JWT Secret** - Change the JWT secret key in production
4. **Monitor Access Logs** - Track who's accessing what
5. **Regular Backups** - Backup MongoDB regularly
6. **Token Expiration** - Current setting is 30 days (adjust as needed)

---

## 📞 Support

For issues or questions, contact the development team.

---

## 📄 License

Internal use only - Exceed Entertainment / LAP Ventures

---

**Version:** 1.0  
**Last Updated:** March 2026
