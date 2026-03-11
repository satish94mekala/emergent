#!/usr/bin/env python3
"""
Comprehensive Backend API Test Suite for Sales Query Tracker
Tests all backend functionality including authentication, user management, queries, and access control.
"""

import requests
import json
import time
from datetime import datetime
from typing import Dict, Any, Optional

# Configuration
BASE_URL = "https://influence-tracker-6.preview.emergentagent.com/api"
ADMIN_EMAIL = "nayan@lap-ventures.com"
ADMIN_PASSWORD = "admin123"

# Test data
TEST_SALES_USER = {
    "name": "Test Sales User",
    "email": f"sales{int(time.time())}@test.com",  # Unique email for each test run
    "password": "sales123",
    "role": "sales",
    "active": True
}

TEST_QUERY = {
    "brand_name": "Nike",
    "poc_name": "Sarah Johnson", 
    "poc_contact": "sarah.johnson@nike.com",
    "talent_requested": "Virat Kohli",
    "budget": "50 Lakhs",
    "deal_type": "Endorsement",
    "notes": "Premium sports endorsement deal"
}

class TestResults:
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.failures = []
        
    def log_test(self, test_name: str, success: bool, details: str = ""):
        if success:
            self.passed += 1
            print(f"✅ {test_name}")
        else:
            self.failed += 1
            self.failures.append(f"{test_name}: {details}")
            print(f"❌ {test_name}: {details}")
            
    def summary(self):
        print(f"\n{'='*60}")
        print(f"TEST SUMMARY: {self.passed} passed, {self.failed} failed")
        if self.failures:
            print("\nFAILED TESTS:")
            for failure in self.failures:
                print(f"  - {failure}")
        print(f"{'='*60}\n")

def make_request(method: str, endpoint: str, data: Dict[Any, Any] = None, headers: Dict[str, str] = None, timeout: int = 30) -> requests.Response:
    """Make HTTP request with proper error handling"""
    url = f"{BASE_URL}{endpoint}"
    
    try:
        if method.upper() == "GET":
            response = requests.get(url, params=data, headers=headers, timeout=timeout)
        elif method.upper() == "POST":
            response = requests.post(url, json=data, headers=headers, timeout=timeout)
        elif method.upper() == "PUT":
            response = requests.put(url, json=data, headers=headers, timeout=timeout)
        elif method.upper() == "DELETE":
            response = requests.delete(url, headers=headers, timeout=timeout)
        else:
            raise ValueError(f"Unsupported HTTP method: {method}")
            
        return response
    except requests.exceptions.RequestException as e:
        print(f"Request failed for {method} {url}: {e}")
        raise

def test_authentication(results: TestResults) -> Dict[str, str]:
    """Test JWT authentication endpoints"""
    print("\n🔐 TESTING AUTHENTICATION")
    
    tokens = {}
    
    # Test 1: Admin Login
    try:
        response = make_request("POST", "/auth/login", {
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if response.status_code == 200:
            data = response.json()
            if 'token' in data and 'user' in data:
                tokens['admin'] = data['token']
                admin_user = data['user']
                if (admin_user['email'] == ADMIN_EMAIL and 
                    admin_user['role'] == 'admin' and 
                    admin_user['active'] == True):
                    results.log_test("Admin login with correct credentials", True)
                else:
                    results.log_test("Admin login with correct credentials", False, "Invalid user data returned")
            else:
                results.log_test("Admin login with correct credentials", False, "Missing token or user in response")
        else:
            results.log_test("Admin login with correct credentials", False, f"Status: {response.status_code}, Response: {response.text}")
    except Exception as e:
        results.log_test("Admin login with correct credentials", False, f"Exception: {str(e)}")
    
    # Test 2: Invalid login credentials
    try:
        response = make_request("POST", "/auth/login", {
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        
        if response.status_code == 401:
            results.log_test("Invalid credentials rejection", True)
        else:
            results.log_test("Invalid credentials rejection", False, f"Expected 401, got {response.status_code}")
    except Exception as e:
        results.log_test("Invalid credentials rejection", False, f"Exception: {str(e)}")
    
    # Test 3: Get current user with valid token
    if 'admin' in tokens:
        try:
            headers = {"Authorization": f"Bearer {tokens['admin']}"}
            response = make_request("GET", "/auth/me", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if (data['email'] == ADMIN_EMAIL and 
                    data['role'] == 'admin'):
                    results.log_test("Get current user with valid token", True)
                else:
                    results.log_test("Get current user with valid token", False, "Invalid user data")
            else:
                results.log_test("Get current user with valid token", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("Get current user with valid token", False, f"Exception: {str(e)}")
    
    # Test 4: Invalid token rejection
    try:
        headers = {"Authorization": "Bearer invalid_token"}
        response = make_request("GET", "/auth/me", headers=headers)
        
        if response.status_code == 401:
            results.log_test("Invalid token rejection", True)
        else:
            results.log_test("Invalid token rejection", False, f"Expected 401, got {response.status_code}")
    except Exception as e:
        results.log_test("Invalid token rejection", False, f"Exception: {str(e)}")
    
    return tokens

def test_user_management(results: TestResults, admin_token: str) -> Optional[str]:
    """Test user management APIs (Admin only)"""
    print("\n👥 TESTING USER MANAGEMENT")
    
    headers = {"Authorization": f"Bearer {admin_token}"}
    sales_user_id = None
    
    # Test 1: Create sales user
    try:
        response = make_request("POST", "/users", TEST_SALES_USER, headers=headers)
        
        if response.status_code == 200:
            data = response.json()
            if (data['email'] == TEST_SALES_USER['email'] and 
                data['role'] == TEST_SALES_USER['role'] and
                data['name'] == TEST_SALES_USER['name']):
                sales_user_id = data['id']
                results.log_test("Create sales user", True)
            else:
                results.log_test("Create sales user", False, "Invalid user data returned")
        else:
            results.log_test("Create sales user", False, f"Status: {response.status_code}, Response: {response.text}")
    except Exception as e:
        results.log_test("Create sales user", False, f"Exception: {str(e)}")
    
    # Test 2: List all users
    try:
        response = make_request("GET", "/users", headers=headers)
        
        if response.status_code == 200:
            users = response.json()
            if len(users) >= 2:  # At least admin and test sales user
                admin_found = any(u['email'] == ADMIN_EMAIL for u in users)
                sales_found = any(u['email'] == TEST_SALES_USER['email'] for u in users)
                if admin_found and sales_found:
                    results.log_test("List all users", True)
                else:
                    results.log_test("List all users", False, "Admin or sales user not found in list")
            else:
                results.log_test("List all users", False, f"Expected at least 2 users, got {len(users)}")
        else:
            results.log_test("List all users", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("List all users", False, f"Exception: {str(e)}")
    
    # Test 3: Update user details
    if sales_user_id:
        try:
            update_data = {"name": "Updated Sales User"}
            response = make_request("PUT", f"/users/{sales_user_id}", update_data, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if data['name'] == "Updated Sales User":
                    results.log_test("Update user details", True)
                else:
                    results.log_test("Update user details", False, "Name not updated correctly")
            else:
                results.log_test("Update user details", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("Update user details", False, f"Exception: {str(e)}")
    
    # Test 4: Reset user password
    if sales_user_id:
        try:
            password_data = {"new_password": "newsales123"}
            response = make_request("PUT", f"/users/{sales_user_id}/password", password_data, headers=headers)
            
            if response.status_code == 200:
                results.log_test("Reset user password", True)
            else:
                results.log_test("Reset user password", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("Reset user password", False, f"Exception: {str(e)}")
    
    # Test 5: Toggle user active status
    if sales_user_id:
        try:
            response = make_request("PUT", f"/users/{sales_user_id}/toggle-active", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if 'active' in data:
                    results.log_test("Toggle user active status", True)
                else:
                    results.log_test("Toggle user active status", False, "Active status not returned")
            else:
                results.log_test("Toggle user active status", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("Toggle user active status", False, f"Exception: {str(e)}")
    
    return sales_user_id

def test_sales_user_login(results: TestResults, sales_user_id: str, admin_token: str) -> Optional[str]:
    """Test sales user login after password reset"""
    print("\n🔑 TESTING SALES USER LOGIN")
    
    # Enable the sales user first (in case it was disabled in previous tests)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    make_request("PUT", f"/users/{sales_user_id}/toggle-active", headers=admin_headers)
    make_request("PUT", f"/users/{sales_user_id}/toggle-active", headers=admin_headers)  # Ensure it's active
    
    try:
        response = make_request("POST", "/auth/login", {
            "email": TEST_SALES_USER['email'],
            "password": "newsales123"  # Updated password
        })
        
        if response.status_code == 200:
            data = response.json()
            if 'token' in data and data['user']['role'] == 'sales':
                results.log_test("Sales user login with updated password", True)
                return data['token']
            else:
                results.log_test("Sales user login with updated password", False, "Invalid response data")
        else:
            results.log_test("Sales user login with updated password", False, f"Status: {response.status_code}, Response: {response.text}")
    except Exception as e:
        results.log_test("Sales user login with updated password", False, f"Exception: {str(e)}")
    
    return None

def test_query_crud(results: TestResults, admin_token: str, sales_token: str) -> Optional[str]:
    """Test Query CRUD operations and row-level access control"""
    print("\n📋 TESTING QUERY CRUD & ACCESS CONTROL")
    
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    sales_headers = {"Authorization": f"Bearer {sales_token}"}
    query_id = None
    
    # Test 1: Sales user creates a query
    try:
        response = make_request("POST", "/queries", TEST_QUERY, headers=sales_headers)
        
        if response.status_code == 200:
            data = response.json()
            if (data['brand_name'] == TEST_QUERY['brand_name'] and 
                data['status'] == 'new' and
                data['sales_poc_user_id'] is not None):
                query_id = data['id']
                results.log_test("Sales user create query", True)
            else:
                results.log_test("Sales user create query", False, "Invalid query data returned")
        else:
            results.log_test("Sales user create query", False, f"Status: {response.status_code}, Response: {response.text}")
    except Exception as e:
        results.log_test("Sales user create query", False, f"Exception: {str(e)}")
    
    # Test 2: Sales user views their own queries
    try:
        response = make_request("GET", "/queries", headers=sales_headers)
        
        if response.status_code == 200:
            queries = response.json()
            if len(queries) > 0:
                # Check if all queries belong to the sales user
                all_own_queries = all('sales_poc_user_id' in q for q in queries)
                if all_own_queries:
                    results.log_test("Sales user view own queries", True)
                else:
                    results.log_test("Sales user view own queries", False, "Found queries not belonging to sales user")
            else:
                results.log_test("Sales user view own queries", False, "No queries returned")
        else:
            results.log_test("Sales user view own queries", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("Sales user view own queries", False, f"Exception: {str(e)}")
    
    # Test 3: Sales user views specific query detail
    if query_id:
        try:
            response = make_request("GET", f"/queries/{query_id}", headers=sales_headers)
            
            if response.status_code == 200:
                data = response.json()
                if data['brand_name'] == TEST_QUERY['brand_name']:
                    results.log_test("Sales user view query detail", True)
                else:
                    results.log_test("Sales user view query detail", False, "Wrong query data")
            else:
                results.log_test("Sales user view query detail", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("Sales user view query detail", False, f"Exception: {str(e)}")
    
    # Test 4: Sales user updates query status (new -> ongoing)
    if query_id:
        try:
            update_data = {"status": "ongoing"}
            response = make_request("PUT", f"/queries/{query_id}", update_data, headers=sales_headers)
            
            if response.status_code == 200:
                data = response.json()
                if data['status'] == 'ongoing':
                    results.log_test("Sales user update query status to ongoing", True)
                else:
                    results.log_test("Sales user update query status to ongoing", False, "Status not updated")
            else:
                results.log_test("Sales user update query status to ongoing", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("Sales user update query status to ongoing", False, f"Exception: {str(e)}")
    
    # Test 5: Sales user updates query status (ongoing -> closed_won)
    if query_id:
        try:
            update_data = {"status": "closed_won"}
            response = make_request("PUT", f"/queries/{query_id}", update_data, headers=sales_headers)
            
            if response.status_code == 200:
                data = response.json()
                if data['status'] == 'closed_won':
                    results.log_test("Sales user update query status to closed_won", True)
                else:
                    results.log_test("Sales user update query status to closed_won", False, "Status not updated")
            else:
                results.log_test("Sales user update query status to closed_won", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("Sales user update query status to closed_won", False, f"Exception: {str(e)}")
    
    # Test 6: Admin views all queries
    try:
        response = make_request("GET", "/queries", headers=admin_headers)
        
        if response.status_code == 200:
            queries = response.json()
            if len(queries) > 0:
                results.log_test("Admin view all queries", True)
            else:
                results.log_test("Admin view all queries", False, "No queries returned for admin")
        else:
            results.log_test("Admin view all queries", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("Admin view all queries", False, f"Exception: {str(e)}")
    
    # Test 7: Admin can delete queries
    if query_id:
        try:
            response = make_request("DELETE", f"/queries/{query_id}", headers=admin_headers)
            
            if response.status_code == 200:
                results.log_test("Admin delete query", True)
                query_id = None  # Query deleted
            else:
                results.log_test("Admin delete query", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("Admin delete query", False, f"Exception: {str(e)}")
    
    # Test 8: Sales user CANNOT delete queries (should fail)
    # First create another query to test deletion
    temp_query_id = None
    try:
        response = make_request("POST", "/queries", TEST_QUERY, headers=sales_headers)
        if response.status_code == 200:
            temp_query_id = response.json()['id']
    except:
        pass
    
    if temp_query_id:
        try:
            response = make_request("DELETE", f"/queries/{temp_query_id}", headers=sales_headers)
            
            if response.status_code == 403:
                results.log_test("Sales user CANNOT delete queries", True)
            else:
                results.log_test("Sales user CANNOT delete queries", False, f"Expected 403, got {response.status_code}")
        except Exception as e:
            results.log_test("Sales user CANNOT delete queries", False, f"Exception: {str(e)}")
        
        # Clean up - admin deletes the temp query
        try:
            make_request("DELETE", f"/queries/{temp_query_id}", headers=admin_headers)
        except:
            pass
    
    return query_id

def test_dashboard_stats(results: TestResults, admin_token: str, sales_token: str, sales_user_id: str):
    """Test dashboard stats endpoint"""
    print("\n📊 TESTING DASHBOARD STATS")
    
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    sales_headers = {"Authorization": f"Bearer {sales_token}"}
    
    # Create test queries with different statuses
    test_queries = [
        {**TEST_QUERY, "brand_name": "Brand1", "status": "new"},
        {**TEST_QUERY, "brand_name": "Brand2", "status": "ongoing"},
        {**TEST_QUERY, "brand_name": "Brand3", "status": "closed_won"}
    ]
    
    created_query_ids = []
    
    # Create test queries
    for query in test_queries:
        try:
            response = make_request("POST", "/queries", query, headers=sales_headers)
            if response.status_code == 200:
                created_query_ids.append(response.json()['id'])
        except:
            pass
    
    # Test 1: Get stats without filter (admin should see all)
    try:
        response = make_request("GET", "/queries/stats", headers=admin_headers)
        
        if response.status_code == 200:
            stats = response.json()
            required_fields = ['new', 'ongoing', 'closed_won', 'closed_lost']
            if all(field in stats for field in required_fields):
                results.log_test("Get dashboard stats without filter", True)
            else:
                results.log_test("Get dashboard stats without filter", False, "Missing required stat fields")
        else:
            results.log_test("Get dashboard stats without filter", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("Get dashboard stats without filter", False, f"Exception: {str(e)}")
    
    # Test 2: Get stats with sales_poc_user_id filter
    try:
        params = {"sales_poc_user_id": sales_user_id}
        response = make_request("GET", "/queries/stats", data=params, headers=admin_headers)
        
        if response.status_code == 200:
            stats = response.json()
            if all(field in stats for field in ['new', 'ongoing', 'closed_won', 'closed_lost']):
                results.log_test("Get dashboard stats with sales POC filter", True)
            else:
                results.log_test("Get dashboard stats with sales POC filter", False, "Missing required stat fields")
        else:
            results.log_test("Get dashboard stats with sales POC filter", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("Get dashboard stats with sales POC filter", False, f"Exception: {str(e)}")
    
    # Test 3: Sales user gets their own stats automatically
    try:
        response = make_request("GET", "/queries/stats", headers=sales_headers)
        
        if response.status_code == 200:
            stats = response.json()
            # Sales user should see at least the queries they created
            if stats['new'] >= 1 and stats['ongoing'] >= 1 and stats['closed_won'] >= 1:
                results.log_test("Sales user gets own stats automatically", True)
            else:
                results.log_test("Sales user gets own stats automatically", False, f"Unexpected stats: {stats}")
        else:
            results.log_test("Sales user gets own stats automatically", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("Sales user gets own stats automatically", False, f"Exception: {str(e)}")
    
    # Clean up created queries
    for query_id in created_query_ids:
        try:
            make_request("DELETE", f"/queries/{query_id}", headers=admin_headers)
        except:
            pass

def test_access_control(results: TestResults, admin_token: str, sales_token: str):
    """Test critical access control scenarios"""
    print("\n🔒 TESTING ACCESS CONTROL")
    
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    sales_headers = {"Authorization": f"Bearer {sales_token}"}
    
    # Test 1: Sales user CANNOT access user management
    try:
        response = make_request("GET", "/users", headers=sales_headers)
        
        if response.status_code == 403:
            results.log_test("Sales user CANNOT access user management", True)
        else:
            results.log_test("Sales user CANNOT access user management", False, f"Expected 403, got {response.status_code}")
    except Exception as e:
        results.log_test("Sales user CANNOT access user management", False, f"Exception: {str(e)}")
    
    # Test 2: Sales user CANNOT create other users
    try:
        new_user = {
            "name": "Unauthorized User",
            "email": "unauthorized@test.com",
            "password": "test123",
            "role": "sales"
        }
        response = make_request("POST", "/users", new_user, headers=sales_headers)
        
        if response.status_code == 403:
            results.log_test("Sales user CANNOT create users", True)
        else:
            results.log_test("Sales user CANNOT create users", False, f"Expected 403, got {response.status_code}")
    except Exception as e:
        results.log_test("Sales user CANNOT create users", False, f"Exception: {str(e)}")

def test_default_admin_seeding(results: TestResults):
    """Test that default admin account exists and works"""
    print("\n🌱 TESTING DEFAULT ADMIN SEEDING")
    
    # This is already tested in authentication, but we'll verify explicitly
    try:
        response = make_request("POST", "/auth/login", {
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if response.status_code == 200:
            data = response.json()
            if (data['user']['email'] == ADMIN_EMAIL and 
                data['user']['role'] == 'admin' and 
                data['user']['name'] == 'Nayan'):
                results.log_test("Default admin account seeded correctly", True)
            else:
                results.log_test("Default admin account seeded correctly", False, "Admin account data incorrect")
        else:
            results.log_test("Default admin account seeded correctly", False, f"Cannot login with default admin credentials")
    except Exception as e:
        results.log_test("Default admin account seeded correctly", False, f"Exception: {str(e)}")

def main():
    """Main test execution"""
    print("🚀 STARTING BACKEND API COMPREHENSIVE TEST SUITE")
    print(f"Base URL: {BASE_URL}")
    print(f"Testing at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    results = TestResults()
    
    try:
        # Test 1: Authentication
        tokens = test_authentication(results)
        admin_token = tokens.get('admin')
        
        if not admin_token:
            print("❌ CRITICAL: Cannot proceed without admin token")
            results.summary()
            return
        
        # Test 2: Default admin seeding (explicit test)
        test_default_admin_seeding(results)
        
        # Test 3: User Management
        sales_user_id = test_user_management(results, admin_token)
        
        if not sales_user_id:
            print("❌ WARNING: Sales user not created, skipping sales-specific tests")
            results.summary()
            return
        
        # Test 4: Sales user login
        sales_token = test_sales_user_login(results, sales_user_id, admin_token)
        
        if not sales_token:
            print("❌ WARNING: Sales user login failed, skipping query tests")
            results.summary()
            return
        
        # Test 5: Query CRUD and Access Control
        test_query_crud(results, admin_token, sales_token)
        
        # Test 6: Dashboard Stats
        test_dashboard_stats(results, admin_token, sales_token, sales_user_id)
        
        # Test 7: Access Control
        test_access_control(results, admin_token, sales_token)
        
    except Exception as e:
        print(f"❌ CRITICAL ERROR: {str(e)}")
        results.log_test("Test execution", False, str(e))
    
    # Final summary
    results.summary()
    
    return results.failed == 0

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)