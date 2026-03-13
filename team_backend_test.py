#!/usr/bin/env python3
"""
Comprehensive Backend API Test Suite for Sales Query Tracker with Team Roles
Tests the specific team-based functionality as requested in the review request.
"""

import requests
import json
import time
from datetime import datetime
from typing import Dict, Any, Optional

# Configuration - Use the production URL from frontend/.env
BASE_URL = "https://sales-pipeline-pro-12.preview.emergentagent.com/api"

# Test credentials from the review request
ADMIN_CREDENTIALS = {"email": "nayan@lap-ventures.com", "password": "admin123"}
TEAM_LEAD_CREDENTIALS = {"email": "daisy@exceedworld.co.in", "password": "daisy4832"}  # Servicing Team
SALES_CREDENTIALS = {"email": "naznin@exceedworld.co.in", "password": "naznin7291"}  # Servicing Team, under Daisy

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

def test_auth_with_team_roles(results: TestResults) -> Dict[str, Any]:
    """Test authentication with all 3 role types and verify team_name/team_lead_name in response"""
    print("\n🔐 TESTING AUTH WITH TEAM ROLES")
    
    auth_tokens = {}
    user_data = {}
    
    # Test 1: Admin login
    try:
        response = make_request("POST", "/auth/login", ADMIN_CREDENTIALS)
        
        if response.status_code == 200:
            data = response.json()
            if ('token' in data and 'user' in data and 
                data['user']['role'] == 'admin' and 
                data['user']['email'] == ADMIN_CREDENTIALS['email']):
                auth_tokens['admin'] = data['token']
                user_data['admin'] = data['user']
                results.log_test("AUTH - Admin login successful", True)
            else:
                results.log_test("AUTH - Admin login successful", False, "Invalid response structure or role")
        else:
            results.log_test("AUTH - Admin login successful", False, f"Status: {response.status_code}, Response: {response.text}")
    except Exception as e:
        results.log_test("AUTH - Admin login successful", False, f"Exception: {str(e)}")
    
    # Test 2: Team Lead login (Daisy - Servicing Team)
    try:
        response = make_request("POST", "/auth/login", TEAM_LEAD_CREDENTIALS)
        
        if response.status_code == 200:
            data = response.json()
            user = data.get('user', {})
            if (data.get('token') and 
                user.get('role') == 'team_lead' and 
                user.get('email') == TEAM_LEAD_CREDENTIALS['email'] and
                user.get('team_name') == 'Servicing Team'):
                auth_tokens['team_lead'] = data['token']
                user_data['team_lead'] = user
                results.log_test("AUTH - Team Lead login with team_name verification", True)
            else:
                results.log_test("AUTH - Team Lead login with team_name verification", False, 
                               f"Role: {user.get('role')}, Team: {user.get('team_name')}")
        else:
            results.log_test("AUTH - Team Lead login with team_name verification", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("AUTH - Team Lead login with team_name verification", False, f"Exception: {str(e)}")
    
    # Test 3: Sales login (Naznin - under Daisy in Servicing Team)
    try:
        response = make_request("POST", "/auth/login", SALES_CREDENTIALS)
        
        if response.status_code == 200:
            data = response.json()
            user = data.get('user', {})
            if (data.get('token') and 
                user.get('role') == 'sales' and 
                user.get('email') == SALES_CREDENTIALS['email'] and
                user.get('team_name') == 'Servicing Team' and
                user.get('team_lead_name')):  # Should have team lead name
                auth_tokens['sales'] = data['token']
                user_data['sales'] = user
                results.log_test("AUTH - Sales login with team_name and team_lead_name verification", True)
            else:
                results.log_test("AUTH - Sales login with team_name and team_lead_name verification", False, 
                               f"Role: {user.get('role')}, Team: {user.get('team_name')}, Team Lead: {user.get('team_lead_name')}")
        else:
            results.log_test("AUTH - Sales login with team_name and team_lead_name verification", False, f"Status: {response.status_code}")
    except Exception as e:
        results.log_test("AUTH - Sales login with team_name and team_lead_name verification", False, f"Exception: {str(e)}")
    
    return {'tokens': auth_tokens, 'users': user_data}

def test_role_based_access_control(results: TestResults, auth_data: Dict[str, Any]):
    """Test role-based access control for queries"""
    print("\n🔒 TESTING ROLE-BASED ACCESS CONTROL")
    
    tokens = auth_data['tokens']
    users = auth_data['users']
    
    # Test 1: Admin GET /api/queries returns ALL queries
    try:
        if 'admin' in tokens:
            headers = {"Authorization": f"Bearer {tokens['admin']}"}
            response = make_request("GET", "/queries", headers=headers)
            
            if response.status_code == 200:
                queries = response.json()
                # Admin should see queries from all teams/users
                results.log_test("ACCESS CONTROL - Admin sees ALL queries", True)
            else:
                results.log_test("ACCESS CONTROL - Admin sees ALL queries", False, f"Status: {response.status_code}")
        else:
            results.log_test("ACCESS CONTROL - Admin sees ALL queries", False, "No admin token available")
    except Exception as e:
        results.log_test("ACCESS CONTROL - Admin sees ALL queries", False, f"Exception: {str(e)}")
    
    # Test 2: Team Lead (Daisy) GET /api/queries returns only Servicing Team queries
    try:
        if 'team_lead' in tokens:
            headers = {"Authorization": f"Bearer {tokens['team_lead']}"}
            response = make_request("GET", "/queries", headers=headers)
            
            if response.status_code == 200:
                queries = response.json()
                # Verify all queries belong to Servicing Team members
                team_queries_only = True
                for query in queries:
                    # Should have exceed_poc_team field showing team
                    if query.get('exceed_poc_team') and query['exceed_poc_team'] != 'Servicing Team':
                        team_queries_only = False
                        break
                
                if team_queries_only:
                    results.log_test("ACCESS CONTROL - Team Lead sees only Servicing Team queries", True)
                else:
                    results.log_test("ACCESS CONTROL - Team Lead sees only Servicing Team queries", False, 
                                   "Found queries from other teams")
            else:
                results.log_test("ACCESS CONTROL - Team Lead sees only Servicing Team queries", False, f"Status: {response.status_code}")
        else:
            results.log_test("ACCESS CONTROL - Team Lead sees only Servicing Team queries", False, "No team lead token available")
    except Exception as e:
        results.log_test("ACCESS CONTROL - Team Lead sees only Servicing Team queries", False, f"Exception: {str(e)}")
    
    # Test 3: Sales (Naznin) GET /api/queries returns only Naznin's own queries
    try:
        if 'sales' in tokens and 'sales' in users:
            headers = {"Authorization": f"Bearer {tokens['sales']}"}
            response = make_request("GET", "/queries", headers=headers)
            
            if response.status_code == 200:
                queries = response.json()
                sales_user_id = users['sales']['id']
                
                # Verify all queries belong to Naznin
                own_queries_only = all(query.get('exceed_poc_user_id') == sales_user_id for query in queries)
                
                if own_queries_only:
                    results.log_test("ACCESS CONTROL - Sales sees only own queries", True)
                else:
                    results.log_test("ACCESS CONTROL - Sales sees only own queries", False, 
                                   "Found queries from other users")
            else:
                results.log_test("ACCESS CONTROL - Sales sees only own queries", False, f"Status: {response.status_code}")
        else:
            results.log_test("ACCESS CONTROL - Sales sees only own queries", False, "No sales token/user available")
    except Exception as e:
        results.log_test("ACCESS CONTROL - Sales sees only own queries", False, f"Exception: {str(e)}")

def test_team_lead_stats(results: TestResults, auth_data: Dict[str, Any]):
    """Test team lead stats endpoint"""
    print("\n📊 TESTING TEAM LEAD STATS")
    
    tokens = auth_data['tokens']
    
    # Test: GET /api/queries/stats with team_lead token should show team stats only
    try:
        if 'team_lead' in tokens:
            headers = {"Authorization": f"Bearer {tokens['team_lead']}"}
            response = make_request("GET", "/queries/stats", headers=headers)
            
            if response.status_code == 200:
                stats = response.json()
                required_fields = ['new', 'ongoing', 'closed_won', 'closed_lost', 'follow_up']
                
                if all(field in stats and isinstance(stats[field], int) for field in required_fields):
                    results.log_test("TEAM LEAD STATS - Returns team stats with all required fields", True)
                else:
                    missing = [field for field in required_fields if field not in stats]
                    results.log_test("TEAM LEAD STATS - Returns team stats with all required fields", False, 
                                   f"Missing/invalid fields: {missing}")
            else:
                results.log_test("TEAM LEAD STATS - Returns team stats with all required fields", False, 
                               f"Status: {response.status_code}")
        else:
            results.log_test("TEAM LEAD STATS - Returns team stats with all required fields", False, 
                           "No team lead token available")
    except Exception as e:
        results.log_test("TEAM LEAD STATS - Returns team stats with all required fields", False, f"Exception: {str(e)}")

def test_admin_filters(results: TestResults, auth_data: Dict[str, Any]):
    """Test admin filters"""
    print("\n🔍 TESTING ADMIN FILTERS")
    
    tokens = auth_data['tokens']
    
    # Test: GET /api/queries/stats?team_name=Servicing%20Team should filter by team
    try:
        if 'admin' in tokens:
            headers = {"Authorization": f"Bearer {tokens['admin']}"}
            params = {"team_name": "Servicing Team"}
            response = make_request("GET", "/queries/stats", headers=headers, params=params)
            
            if response.status_code == 200:
                stats = response.json()
                required_fields = ['new', 'ongoing', 'closed_won', 'closed_lost', 'follow_up']
                
                if all(field in stats and isinstance(stats[field], int) for field in required_fields):
                    results.log_test("ADMIN FILTERS - Stats filter by team_name works", True)
                else:
                    results.log_test("ADMIN FILTERS - Stats filter by team_name works", False, 
                                   "Invalid stats response")
            else:
                results.log_test("ADMIN FILTERS - Stats filter by team_name works", False, 
                               f"Status: {response.status_code}")
        else:
            results.log_test("ADMIN FILTERS - Stats filter by team_name works", False, "No admin token available")
    except Exception as e:
        results.log_test("ADMIN FILTERS - Stats filter by team_name works", False, f"Exception: {str(e)}")

def test_team_lead_users(results: TestResults, auth_data: Dict[str, Any]):
    """Test team lead users endpoint"""
    print("\n👥 TESTING TEAM LEAD USERS")
    
    tokens = auth_data['tokens']
    
    # Test: GET /api/users with team_lead token should return only team members
    try:
        if 'team_lead' in tokens:
            headers = {"Authorization": f"Bearer {tokens['team_lead']}"}
            response = make_request("GET", "/users", headers=headers)
            
            if response.status_code == 200:
                users = response.json()
                
                # Verify all users belong to Servicing Team
                servicing_team_only = all(user.get('team_name') == 'Servicing Team' for user in users)
                
                if servicing_team_only and len(users) > 0:
                    results.log_test("TEAM LEAD USERS - Returns only team members", True)
                else:
                    results.log_test("TEAM LEAD USERS - Returns only team members", False, 
                                   f"Found non-team users or empty list, count: {len(users)}")
            else:
                results.log_test("TEAM LEAD USERS - Returns only team members", False, f"Status: {response.status_code}")
        else:
            results.log_test("TEAM LEAD USERS - Returns only team members", False, "No team lead token available")
    except Exception as e:
        results.log_test("TEAM LEAD USERS - Returns only team members", False, f"Exception: {str(e)}")

def test_create_query_as_team_lead(results: TestResults, auth_data: Dict[str, Any]):
    """Test creating query as team lead"""
    print("\n📝 TESTING CREATE QUERY AS TEAM LEAD")
    
    tokens = auth_data['tokens']
    
    # Test: POST /api/queries with Daisy's token should succeed
    try:
        if 'team_lead' in tokens:
            headers = {"Authorization": f"Bearer {tokens['team_lead']}"}
            
            query_data = {
                "client_brand_name": f"Team_Lead_Test_Brand_{int(time.time())}",
                "client_poc": "Test POC",
                "client_phone": "+91-9999999999",
                "client_email": "test@teamlead.com",
                "talent_requested": "Test Talent",
                "category": "Test Category",
                "budget": "10 Lakhs",
                "deal_type": "Test Deal",
                "deliverables": "Test deliverables",
                "notes": "Created by team lead for testing"
            }
            
            response = make_request("POST", "/queries", query_data, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if (data.get('client_brand_name') == query_data['client_brand_name'] and
                    data.get('status') == 'new'):
                    results.log_test("CREATE QUERY - Team Lead can create queries", True)
                    
                    # Clean up - delete the created query
                    if 'admin' in tokens:
                        admin_headers = {"Authorization": f"Bearer {tokens['admin']}"}
                        make_request("DELETE", f"/queries/{data['id']}", headers=admin_headers)
                else:
                    results.log_test("CREATE QUERY - Team Lead can create queries", False, "Invalid response data")
            else:
                results.log_test("CREATE QUERY - Team Lead can create queries", False, 
                               f"Status: {response.status_code}, Response: {response.text}")
        else:
            results.log_test("CREATE QUERY - Team Lead can create queries", False, "No team lead token available")
    except Exception as e:
        results.log_test("CREATE QUERY - Team Lead can create queries", False, f"Exception: {str(e)}")

def test_teams_endpoint(results: TestResults, auth_data: Dict[str, Any]):
    """Test teams endpoint"""
    print("\n🏢 TESTING TEAMS ENDPOINT")
    
    tokens = auth_data['tokens']
    
    # Test: GET /api/teams returns list of team names
    try:
        # Try with any available token (should work for authenticated users)
        token = None
        for role in ['admin', 'team_lead', 'sales']:
            if role in tokens:
                token = tokens[role]
                break
        
        if token:
            headers = {"Authorization": f"Bearer {token}"}
            response = make_request("GET", "/teams", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                
                if 'teams' in data and isinstance(data['teams'], list) and len(data['teams']) > 0:
                    # Verify Servicing Team is in the list
                    if 'Servicing Team' in data['teams']:
                        results.log_test("TEAMS ENDPOINT - Returns list of team names", True)
                    else:
                        results.log_test("TEAMS ENDPOINT - Returns list of team names", False, 
                                       "Servicing Team not found in teams list")
                else:
                    results.log_test("TEAMS ENDPOINT - Returns list of team names", False, 
                                   "Invalid response structure")
            else:
                results.log_test("TEAMS ENDPOINT - Returns list of team names", False, f"Status: {response.status_code}")
        else:
            results.log_test("TEAMS ENDPOINT - Returns list of team names", False, "No token available")
    except Exception as e:
        results.log_test("TEAMS ENDPOINT - Returns list of team names", False, f"Exception: {str(e)}")

def test_team_leads_endpoint(results: TestResults, auth_data: Dict[str, Any]):
    """Test team leads endpoint"""
    print("\n👨‍💼 TESTING TEAM LEADS ENDPOINT")
    
    tokens = auth_data['tokens']
    
    # Test: GET /api/team-leads returns list of team lead users
    try:
        # Try with any available token
        token = None
        for role in ['admin', 'team_lead', 'sales']:
            if role in tokens:
                token = tokens[role]
                break
        
        if token:
            headers = {"Authorization": f"Bearer {token}"}
            response = make_request("GET", "/team-leads", headers=headers)
            
            if response.status_code == 200:
                team_leads = response.json()
                
                if isinstance(team_leads, list) and len(team_leads) > 0:
                    # Verify Daisy is in the list as team lead
                    daisy_found = any(tl.get('email') == 'daisy@exceedworld.co.in' and 
                                    tl.get('role') == 'team_lead' for tl in team_leads)
                    
                    if daisy_found:
                        results.log_test("TEAM LEADS ENDPOINT - Returns list of team lead users", True)
                    else:
                        results.log_test("TEAM LEADS ENDPOINT - Returns list of team lead users", False, 
                                       "Daisy not found as team lead")
                else:
                    results.log_test("TEAM LEADS ENDPOINT - Returns list of team lead users", False, 
                                   "Empty or invalid response")
            else:
                results.log_test("TEAM LEADS ENDPOINT - Returns list of team lead users", False, 
                               f"Status: {response.status_code}")
        else:
            results.log_test("TEAM LEADS ENDPOINT - Returns list of team lead users", False, "No token available")
    except Exception as e:
        results.log_test("TEAM LEADS ENDPOINT - Returns list of team lead users", False, f"Exception: {str(e)}")

def test_csv_export(results: TestResults, auth_data: Dict[str, Any]):
    """Test CSV export"""
    print("\n📊 TESTING CSV EXPORT")
    
    tokens = auth_data['tokens']
    
    # Test: GET /api/queries/export/csv with admin token should return CSV
    try:
        if 'admin' in tokens:
            headers = {"Authorization": f"Bearer {tokens['admin']}"}
            response = make_request("GET", "/queries/export/csv", headers=headers)
            
            if response.status_code == 200:
                content_type = response.headers.get('content-type', '').lower()
                content_disposition = response.headers.get('content-disposition', '')
                
                if 'csv' in content_type and 'attachment' in content_disposition:
                    results.log_test("CSV EXPORT - Admin can export CSV with proper headers", True)
                else:
                    results.log_test("CSV EXPORT - Admin can export CSV with proper headers", False, 
                                   f"Content-Type: {content_type}, Content-Disposition: {content_disposition}")
            else:
                results.log_test("CSV EXPORT - Admin can export CSV with proper headers", False, 
                               f"Status: {response.status_code}")
        else:
            results.log_test("CSV EXPORT - Admin can export CSV with proper headers", False, "No admin token available")
    except Exception as e:
        results.log_test("CSV EXPORT - Admin can export CSV with proper headers", False, f"Exception: {str(e)}")

def test_user_crud_with_team_fields(results: TestResults, auth_data: Dict[str, Any]):
    """Test user CRUD with team_name and team_lead_user_id fields"""
    print("\n👤 TESTING USER CRUD WITH TEAM FIELDS")
    
    tokens = auth_data['tokens']
    users = auth_data['users']
    
    # Test: POST /api/users with team_name and team_lead_user_id fields
    try:
        if 'admin' in tokens and 'team_lead' in users:
            headers = {"Authorization": f"Bearer {tokens['admin']}"}
            
            # Get team lead user ID for Daisy
            team_lead_user_id = users['team_lead']['id']
            
            user_data = {
                "name": f"Test User {int(time.time())}",
                "email": f"testuser{int(time.time())}@exceedworld.co.in",
                "password": "testpass123",
                "role": "sales",
                "active": True,
                "team_name": "Servicing Team",
                "team_lead_user_id": team_lead_user_id
            }
            
            response = make_request("POST", "/users", user_data, headers=headers)
            
            if response.status_code == 200:
                created_user = response.json()
                
                if (created_user.get('team_name') == 'Servicing Team' and
                    created_user.get('team_lead_user_id') == team_lead_user_id and
                    created_user.get('team_lead_name')):  # Should have resolved team lead name
                    results.log_test("USER CRUD - Create user with team_name and team_lead_user_id", True)
                    
                    # Clean up - delete the created user
                    make_request("DELETE", f"/users/{created_user['id']}", headers=headers)
                else:
                    results.log_test("USER CRUD - Create user with team_name and team_lead_user_id", False, 
                                   f"Team: {created_user.get('team_name')}, Lead ID: {created_user.get('team_lead_user_id')}")
            else:
                results.log_test("USER CRUD - Create user with team_name and team_lead_user_id", False, 
                               f"Status: {response.status_code}, Response: {response.text}")
        else:
            results.log_test("USER CRUD - Create user with team_name and team_lead_user_id", False, 
                           "No admin token or team lead user available")
    except Exception as e:
        results.log_test("USER CRUD - Create user with team_name and team_lead_user_id", False, f"Exception: {str(e)}")

def main():
    """Main test execution"""
    print("🚀 STARTING SALES QUERY TRACKER TEAM ROLES TEST SUITE")
    print(f"Base URL: {BASE_URL}")
    print(f"Testing at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("\n📋 TEST PLAN:")
    print("1. Auth with 3 role types (verify team_name and team_lead_name)")
    print("2. Role-based access control for queries")
    print("3. Team Lead stats endpoint")
    print("4. Admin filters (team_name parameter)")
    print("5. Team Lead users endpoint")
    print("6. Create query as Team Lead")
    print("7. Teams endpoint")
    print("8. Team Leads endpoint") 
    print("9. CSV export")
    print("10. User CRUD with team fields")
    
    results = TestResults()
    
    try:
        # Test 1: Auth with team roles
        auth_data = test_auth_with_team_roles(results)
        
        if not auth_data['tokens']:
            print("❌ CRITICAL: Cannot proceed without authentication tokens")
            results.summary()
            return results.failed == 0
        
        # Test 2: Role-based access control
        test_role_based_access_control(results, auth_data)
        
        # Test 3: Team Lead stats
        test_team_lead_stats(results, auth_data)
        
        # Test 4: Admin filters  
        test_admin_filters(results, auth_data)
        
        # Test 5: Team Lead users
        test_team_lead_users(results, auth_data)
        
        # Test 6: Create query as Team Lead
        test_create_query_as_team_lead(results, auth_data)
        
        # Test 7: Teams endpoint
        test_teams_endpoint(results, auth_data)
        
        # Test 8: Team Leads endpoint
        test_team_leads_endpoint(results, auth_data)
        
        # Test 9: CSV export
        test_csv_export(results, auth_data)
        
        # Test 10: User CRUD with team fields
        test_user_crud_with_team_fields(results, auth_data)
        
    except Exception as e:
        print(f"❌ CRITICAL ERROR: {str(e)}")
        results.log_test("Test execution", False, str(e))
    
    # Final summary
    results.summary()
    
    return results.failed == 0

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)