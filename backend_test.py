#!/usr/bin/env python3
"""
Comprehensive Backend API Test Suite for Sales Query Tracker
Tests all backend functionality according to the review request specification.
"""

import requests
import json
import time
from datetime import datetime
from typing import Dict, Any, Optional

# Configuration - Use the production URL from frontend/.env
BASE_URL = "https://sales-pipeline-pro-12.preview.emergentagent.com/api"
ADMIN_EMAIL = "nayan@lap-ventures.com"
ADMIN_PASSWORD = "admin123"

# Test data using the correct schema
TEST_SALES_USER = {
    "name": "Sarah Johnson",
    "email": f"sarah.johnson{int(time.time())}@exceed.com",  # Unique email for each test run
    "password": "sales123",
    "role": "sales",
    "active": True
}

TEST_QUERY_1 = {
    "client_brand_name": "Nike India",
    "client_poc": "Rajesh Kumar",
    "client_phone": "+91-9876543210",
    "client_email": "rajesh.kumar@nike.com",
    "talent_requested": "Virat Kohli",
    "category": "Sports",
    "budget": "50 Lakhs",
    "deal_type": "Brand Endorsement",
    "deliverables": "Social media posts, TV commercial",
    "notes": "Premium sports endorsement deal for cricket gear"
}

TEST_QUERY_2 = {
    "client_brand_name": "Coca Cola",
    "client_poc": "Priya Sharma",
    "client_phone": "+91-9876543211",
    "client_email": "priya.sharma@coca-cola.com",
    "talent_requested": "Alia Bhatt",
    "category": "FMCG",
    "budget": "75 Lakhs",
    "deal_type": "Campaign",
    "deliverables": "Print ads, digital campaign",
    "notes": "Summer campaign for new flavor launch"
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
        print(f"\n{'='*80}")
        print(f"TEST SUMMARY: {self.passed} passed, {self.failed} failed")
        if self.failures:
            print("\nFAILED TESTS:")
            for failure in self.failures:
                print(f"  - {failure}")
        print(f"{'='*80}\n")

def make_request(method: str, endpoint: str, data: Dict[Any, Any] = None, headers: Dict[str, str] = None, params: Dict[str, Any] = None, timeout: int = 30) -> requests.Response:
    """Make HTTP request with proper error handling"""
    url = f"{BASE_URL}{endpoint}"
    
    try:
        if method.upper() == "GET":
            response = requests.get(url, params=params, headers=headers, timeout=timeout)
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
    
    # Test 1: Admin Login with valid credentials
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
                    results.log_test("AUTH Login - Valid admin credentials", True)
                else:
                    results.log_test("AUTH Login - Valid admin credentials", False, "Invalid user data returned")
            else:
                results.log_test("AUTH Login - Valid admin credentials", False, "Missing token or user in response")
        else:
            results.log_test("AUTH Login - Valid admin credentials", False, f"Status: {response.status_code}, Response: {response.text}")
    except Exception as e:
        results.log_test("AUTH Login - Valid admin credentials", False, f"Exception: {str(e)}")
    
    # Test 2: Login with invalid credentials
    try:
        response = make_request("POST", "/auth/login", {
            "email": ADMIN_EMAIL,
            "password": "wrongpassword"
        })
        
        if response.status_code == 401:
            results.log_test("AUTH Login - Invalid credentials rejection", True)
        else:
            results.log_test("AUTH Login - Invalid credentials rejection", False, f"Expected 401, got {response.status_code}")
    except Exception as e:
        results.log_test("AUTH Login - Invalid credentials rejection", False, f"Exception: {str(e)}")
    
    # Test 3: Get current user with valid token (GET /api/auth/me)
    if 'admin' in tokens:
        try:
            headers = {"Authorization": f"Bearer {tokens['admin']}"}
            response = make_request("GET", "/auth/me", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if (data['email'] == ADMIN_EMAIL and 
                    data['role'] == 'admin'):
                    results.log_test("AUTH Me - Get current user with valid token", True)
                else:
                    results.log_test("AUTH Me - Get current user with valid token", False, "Invalid user data")
            else:
                results.log_test("AUTH Me - Get current user with valid token", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("AUTH Me - Get current user with valid token", False, f"Exception: {str(e)}")
    
    # Test 4: Invalid token rejection
    try:
        headers = {"Authorization": "Bearer invalid_token"}
        response = make_request("GET", "/auth/me", headers=headers)
        
        if response.status_code == 401:
            results.log_test("AUTH Me - Invalid token rejection", True)
        else:
            results.log_test("AUTH Me - Invalid token rejection", False, f"Expected 401, got {response.status_code}")
    except Exception as e:
        results.log_test("AUTH Me - Invalid token rejection", False, f"Exception: {str(e)}")
    
    return tokens

def test_user_management(results: TestResults, admin_token: str) -> Optional[str]:
    """Test user management APIs (Admin only)"""
    print("\n👥 TESTING USER MANAGEMENT")
    
    headers = {"Authorization": f"Bearer {admin_token}"}
    sales_user_id = None
    
    # Test 1: GET /api/users - List all users (Admin only)
    try:
        response = make_request("GET", "/users", headers=headers)
        
        if response.status_code == 200:
            users = response.json()
            if len(users) >= 1:  # At least admin should exist
                admin_found = any(u['email'] == ADMIN_EMAIL for u in users)
                if admin_found:
                    results.log_test("USERS List - Admin can list all users", True)
                else:
                    results.log_test("USERS List - Admin can list all users", False, "Admin user not found in list")
            else:
                results.log_test("USERS List - Admin can list all users", False, f"Expected at least 1 user, got {len(users)}")
        else:
            results.log_test("USERS List - Admin can list all users", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("USERS List - Admin can list all users", False, f"Exception: {str(e)}")
    
    # Test 2: POST /api/users - Create sales user (Admin only)
    try:
        response = make_request("POST", "/users", TEST_SALES_USER, headers=headers)
        
        if response.status_code == 200:
            data = response.json()
            if (data['email'] == TEST_SALES_USER['email'] and 
                data['role'] == TEST_SALES_USER['role'] and
                data['name'] == TEST_SALES_USER['name']):
                sales_user_id = data['id']
                results.log_test("USERS Create - Admin can create sales user", True)
            else:
                results.log_test("USERS Create - Admin can create sales user", False, "Invalid user data returned")
        else:
            results.log_test("USERS Create - Admin can create sales user", False, f"Status: {response.status_code}, Response: {response.text}")
    except Exception as e:
        results.log_test("USERS Create - Admin can create sales user", False, f"Exception: {str(e)}")
    
    return sales_user_id

def test_sales_user_login(results: TestResults, sales_user_id: str) -> Optional[str]:
    """Test sales user login"""
    print("\n🔑 TESTING SALES USER LOGIN")
    
    try:
        response = make_request("POST", "/auth/login", {
            "email": TEST_SALES_USER['email'],
            "password": TEST_SALES_USER['password']
        })
        
        if response.status_code == 200:
            data = response.json()
            if 'token' in data and data['user']['role'] == 'sales':
                results.log_test("AUTH Login - Sales user login", True)
                return data['token']
            else:
                results.log_test("AUTH Login - Sales user login", False, "Invalid response data")
        else:
            results.log_test("AUTH Login - Sales user login", False, f"Status: {response.status_code}, Response: {response.text}")
    except Exception as e:
        results.log_test("AUTH Login - Sales user login", False, f"Exception: {str(e)}")
    
    return None

def test_query_operations(results: TestResults, admin_token: str, sales_token: str) -> Optional[str]:
    """Test Query CRUD operations and validation"""
    print("\n📋 TESTING QUERY OPERATIONS")
    
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    sales_headers = {"Authorization": f"Bearer {sales_token}"}
    query_id = None
    
    # Test 1: POST /api/queries - Sales user creates a query
    try:
        response = make_request("POST", "/queries", TEST_QUERY_1, headers=sales_headers)
        
        if response.status_code == 200:
            data = response.json()
            # Verify all required fields are present and correct
            required_fields = ['id', 'client_brand_name', 'client_poc', 'client_phone', 
                             'client_email', 'talent_requested', 'exceed_poc_user_id', 
                             'exceed_poc_name', 'status', 'category', 'budget', 
                             'deal_type', 'deliverables', 'notes', 'created_at', 'updated_at']
            
            missing_fields = [field for field in required_fields if field not in data]
            
            if not missing_fields and data['client_brand_name'] == TEST_QUERY_1['client_brand_name'] and data['status'] == 'new':
                query_id = data['id']
                results.log_test("QUERIES Create - Sales user can create query with all fields", True)
            else:
                results.log_test("QUERIES Create - Sales user can create query with all fields", False, f"Missing fields: {missing_fields} or incorrect data")
        else:
            results.log_test("QUERIES Create - Sales user can create query with all fields", False, f"Status: {response.status_code}, Response: {response.text}")
    except Exception as e:
        results.log_test("QUERIES Create - Sales user can create query with all fields", False, f"Exception: {str(e)}")
    
    # Test 2: Duplicate Prevention - POST /api/queries with same client_brand_name should return 409
    try:
        duplicate_query = TEST_QUERY_1.copy()
        response = make_request("POST", "/queries", duplicate_query, headers=sales_headers)
        
        if response.status_code == 409:
            # Verify meaningful error message
            error_data = response.json()
            if 'detail' in error_data and 'Nike India' in error_data['detail']:
                results.log_test("QUERIES Create - Duplicate prevention returns 409 with meaningful message", True)
            else:
                results.log_test("QUERIES Create - Duplicate prevention returns 409 with meaningful message", False, "Missing meaningful error message")
        else:
            results.log_test("QUERIES Create - Duplicate prevention returns 409 with meaningful message", False, f"Expected 409, got {response.status_code}")
    except Exception as e:
        results.log_test("QUERIES Create - Duplicate prevention returns 409 with meaningful message", False, f"Exception: {str(e)}")
    
    # Test 3: GET /api/queries/{id} - Verify query detail with all fields
    if query_id:
        try:
            response = make_request("GET", f"/queries/{query_id}", headers=sales_headers)
            
            if response.status_code == 200:
                data = response.json()
                # Verify all required fields from review request
                required_fields = ['id', 'client_brand_name', 'client_poc', 'client_phone', 
                                 'client_email', 'talent_requested', 'exceed_poc_user_id', 
                                 'exceed_poc_name', 'status', 'category', 'budget', 
                                 'deal_type', 'deliverables', 'notes', 'created_at', 'updated_at']
                
                all_fields_present = all(field in data for field in required_fields)
                correct_data = data['client_brand_name'] == TEST_QUERY_1['client_brand_name']
                
                if all_fields_present and correct_data:
                    results.log_test("QUERIES Detail - Get query detail returns all required fields", True)
                else:
                    missing = [field for field in required_fields if field not in data]
                    results.log_test("QUERIES Detail - Get query detail returns all required fields", False, f"Missing fields: {missing}")
            else:
                results.log_test("QUERIES Detail - Get query detail returns all required fields", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("QUERIES Detail - Get query detail returns all required fields", False, f"Exception: {str(e)}")
    
    # Test 4: PUT /api/queries/{id} - Update query status (new → ongoing)
    if query_id:
        try:
            update_data = {"status": "ongoing"}
            response = make_request("PUT", f"/queries/{query_id}", update_data, headers=sales_headers)
            
            if response.status_code == 200:
                data = response.json()
                if data['status'] == 'ongoing':
                    results.log_test("QUERIES Update - Status change (new → ongoing)", True)
                else:
                    results.log_test("QUERIES Update - Status change (new → ongoing)", False, "Status not updated correctly")
            else:
                results.log_test("QUERIES Update - Status change (new → ongoing)", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("QUERIES Update - Status change (new → ongoing)", False, f"Exception: {str(e)}")
    
    # Test 5: GET /api/queries - List queries with status filter
    try:
        params = {"status": "ongoing"}
        response = make_request("GET", "/queries", headers=sales_headers, params=params)
        
        if response.status_code == 200:
            queries = response.json()
            if len(queries) > 0 and all(q['status'] == 'ongoing' for q in queries):
                results.log_test("QUERIES List - Status filter works correctly", True)
            else:
                results.log_test("QUERIES List - Status filter works correctly", False, "Status filter not working")
        else:
            results.log_test("QUERIES List - Status filter works correctly", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("QUERIES List - Status filter works correctly", False, f"Exception: {str(e)}")
    
    # Test 6: DELETE /api/queries/{id} - Admin can delete queries
    if query_id:
        try:
            response = make_request("DELETE", f"/queries/{query_id}", headers=admin_headers)
            
            if response.status_code == 200:
                results.log_test("QUERIES Delete - Admin can delete query", True)
                query_id = None
            else:
                results.log_test("QUERIES Delete - Admin can delete query", False, f"Status: {response.status_code}")
        except Exception as e:
            results.log_test("QUERIES Delete - Admin can delete query", False, f"Exception: {str(e)}")
    
    return query_id

def test_stats_endpoint(results: TestResults, admin_token: str, sales_token: str, sales_user_id: str):
    """Test query stats endpoint with follow_up field"""
    print("\n📊 TESTING QUERY STATS")
    
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    sales_headers = {"Authorization": f"Bearer {sales_token}"}
    
    # Create test queries with different statuses for better stats testing
    test_queries = [
        {**TEST_QUERY_2, "client_brand_name": "Brand_New_1"},
        {**TEST_QUERY_2, "client_brand_name": "Brand_Ongoing_2"},
        {**TEST_QUERY_2, "client_brand_name": "Brand_Won_3"}
    ]
    
    created_query_ids = []
    
    # Create test queries and update their statuses
    for i, query in enumerate(test_queries):
        try:
            response = make_request("POST", "/queries", query, headers=sales_headers)
            if response.status_code == 200:
                query_id = response.json()['id']
                created_query_ids.append(query_id)
                
                # Update statuses
                if i == 1:  # Second query -> ongoing
                    make_request("PUT", f"/queries/{query_id}", {"status": "ongoing"}, headers=sales_headers)
                elif i == 2:  # Third query -> closed_won
                    make_request("PUT", f"/queries/{query_id}", {"status": "closed_won"}, headers=sales_headers)
        except:
            pass
    
    # Test 1: GET /api/queries/stats - Returns required fields including follow_up
    try:
        response = make_request("GET", "/queries/stats", headers=admin_headers)
        
        if response.status_code == 200:
            stats = response.json()
            required_fields = ['new', 'ongoing', 'closed_won', 'closed_lost', 'follow_up']
            all_fields_present = all(field in stats for field in required_fields)
            all_are_numbers = all(isinstance(stats[field], int) for field in required_fields)
            
            if all_fields_present and all_are_numbers:
                results.log_test("STATS - Returns all required fields including follow_up", True)
            else:
                missing = [field for field in required_fields if field not in stats]
                results.log_test("STATS - Returns all required fields including follow_up", False, f"Missing/invalid fields: {missing}")
        else:
            results.log_test("STATS - Returns all required fields including follow_up", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("STATS - Returns all required fields including follow_up", False, f"Exception: {str(e)}")
    
    # Test 2: GET /api/queries/stats with exceed_poc_user_id filter
    try:
        params = {"exceed_poc_user_id": sales_user_id}
        response = make_request("GET", "/queries/stats", headers=admin_headers, params=params)
        
        if response.status_code == 200:
            stats = response.json()
            if all(field in stats for field in ['new', 'ongoing', 'closed_won', 'closed_lost', 'follow_up']):
                results.log_test("STATS - Filter by exceed_poc_user_id works", True)
            else:
                results.log_test("STATS - Filter by exceed_poc_user_id works", False, "Stats fields missing")
        else:
            results.log_test("STATS - Filter by exceed_poc_user_id works", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("STATS - Filter by exceed_poc_user_id works", False, f"Exception: {str(e)}")
    
    # Clean up created queries
    for query_id in created_query_ids:
        try:
            make_request("DELETE", f"/queries/{query_id}", headers=admin_headers)
        except:
            pass

def test_row_level_security(results: TestResults, admin_token: str, sales_token: str, sales_user_id: str):
    """Test row-level security: Sales users should only see their own queries"""
    print("\n🔒 TESTING ROW-LEVEL SECURITY")
    
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    sales_headers = {"Authorization": f"Bearer {sales_token}"}
    
    # Create a query as sales user
    query_data = {**TEST_QUERY_1, "client_brand_name": "Security_Test_Brand"}
    sales_query_id = None
    
    try:
        response = make_request("POST", "/queries", query_data, headers=sales_headers)
        if response.status_code == 200:
            sales_query_id = response.json()['id']
    except:
        pass
    
    # Test 1: Sales user can only see their own queries
    try:
        response = make_request("GET", "/queries", headers=sales_headers)
        
        if response.status_code == 200:
            queries = response.json()
            # All queries should belong to the sales user
            all_own_queries = all(q.get('exceed_poc_user_id') == sales_user_id for q in queries)
            
            if all_own_queries:
                results.log_test("SECURITY - Sales user only sees own queries", True)
            else:
                results.log_test("SECURITY - Sales user only sees own queries", False, "Sales user can see other users' queries")
        else:
            results.log_test("SECURITY - Sales user only sees own queries", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("SECURITY - Sales user only sees own queries", False, f"Exception: {str(e)}")
    
    # Test 2: Sales user cannot access user management
    try:
        response = make_request("GET", "/users", headers=sales_headers)
        
        if response.status_code == 403:
            results.log_test("SECURITY - Sales user cannot access user management", True)
        else:
            results.log_test("SECURITY - Sales user cannot access user management", False, f"Expected 403, got {response.status_code}")
    except Exception as e:
        results.log_test("SECURITY - Sales user cannot access user management", False, f"Exception: {str(e)}")
    
    # Test 3: Sales user cannot delete queries
    if sales_query_id:
        try:
            response = make_request("DELETE", f"/queries/{sales_query_id}", headers=sales_headers)
            
            if response.status_code == 403:
                results.log_test("SECURITY - Sales user cannot delete queries", True)
            else:
                results.log_test("SECURITY - Sales user cannot delete queries", False, f"Expected 403, got {response.status_code}")
        except Exception as e:
            results.log_test("SECURITY - Sales user cannot delete queries", False, f"Exception: {str(e)}")
        
        # Clean up - admin deletes the query
        try:
            make_request("DELETE", f"/queries/{sales_query_id}", headers=admin_headers)
        except:
            pass

def test_csv_export(results: TestResults, admin_token: str, sales_token: str):
    """Test CSV export functionality (Admin only)"""
    print("\n📊 TESTING CSV EXPORT")
    
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    sales_headers = {"Authorization": f"Bearer {sales_token}"}
    
    # Test 1: Admin can access CSV export
    try:
        response = make_request("GET", "/queries/export/csv", headers=admin_headers)
        
        if response.status_code == 200:
            # Check if response is CSV format
            content_type = response.headers.get('content-type', '')
            if 'csv' in content_type.lower():
                results.log_test("CSV Export - Admin can export CSV", True)
            else:
                results.log_test("CSV Export - Admin can export CSV", False, f"Wrong content type: {content_type}")
        else:
            results.log_test("CSV Export - Admin can export CSV", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("CSV Export - Admin can export CSV", False, f"Exception: {str(e)}")
    
    # Test 2: Sales user cannot access CSV export
    try:
        response = make_request("GET", "/queries/export/csv", headers=sales_headers)
        
        if response.status_code == 403:
            results.log_test("CSV Export - Sales user cannot export CSV", True)
        else:
            results.log_test("CSV Export - Sales user cannot export CSV", False, f"Expected 403, got {response.status_code}")
    except Exception as e:
        results.log_test("CSV Export - Sales user cannot export CSV", False, f"Exception: {str(e)}")

def main():
    """Main test execution"""
    print("🚀 STARTING COMPREHENSIVE BACKEND API TEST SUITE")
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
            return results.failed == 0
        
        # Test 2: User Management (Admin only)
        sales_user_id = test_user_management(results, admin_token)
        
        if not sales_user_id:
            print("❌ WARNING: Sales user not created, skipping sales-specific tests")
            results.summary()
            return results.failed == 0
        
        # Test 3: Sales user login
        sales_token = test_sales_user_login(results, sales_user_id)
        
        if not sales_token:
            print("❌ WARNING: Sales user login failed, skipping query tests")
            results.summary()
            return results.failed == 0
        
        # Test 4: Query Operations (Create, Read, Update, Delete, Duplicate Prevention)
        test_query_operations(results, admin_token, sales_token)
        
        # Test 5: Stats Endpoint (with follow_up field)
        test_stats_endpoint(results, admin_token, sales_token, sales_user_id)
        
        # Test 6: Row-level Security
        test_row_level_security(results, admin_token, sales_token, sales_user_id)
        
        # Test 7: CSV Export (Admin only)
        test_csv_export(results, admin_token, sales_token)
        
    except Exception as e:
        print(f"❌ CRITICAL ERROR: {str(e)}")
        results.log_test("Test execution", False, str(e))
    
    # Final summary
    results.summary()
    
    return results.failed == 0

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)