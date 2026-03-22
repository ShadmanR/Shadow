import requests
import sys
import json
from datetime import datetime

class ShadowAPITester:
    def __init__(self, base_url="https://shadow-companion-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.session_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"Response: {response.json()}")
                except:
                    print(f"Response: {response.text}")

            return success, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "", 200)

    def test_chat_basic(self):
        """Test basic chat functionality"""
        success, response = self.run_test(
            "Basic Chat",
            "POST",
            "chat",
            200,
            data={"message": "Hello Shadow, how are you?", "mode": "chat"}
        )
        if success and 'session_id' in response:
            self.session_id = response['session_id']
            print(f"📝 Session ID: {self.session_id}")
        return success

    def test_sad_flow_talk(self):
        """Test sad flow - talk option"""
        return self.run_test(
            "Sad Flow - Talk",
            "POST",
            "sad-flow",
            200,
            data={"choice": "talk", "message": "I'm feeling really down today"}
        )

    def test_sad_flow_hold(self):
        """Test sad flow - hold option"""
        return self.run_test(
            "Sad Flow - Hold",
            "POST",
            "sad-flow",
            200,
            data={"choice": "hold"}
        )

    def test_remind_great(self):
        """Test remind me I'm great feature"""
        return self.run_test(
            "Remind Me I'm Great",
            "GET",
            "remind-great",
            200
        )

    def test_roast_me(self):
        """Test roast me feature"""
        return self.run_test(
            "Roast Me",
            "GET",
            "roast",
            200
        )

    def test_share_something(self):
        """Test share something (gossip mode)"""
        return self.run_test(
            "Share Something",
            "POST",
            "share",
            200,
            data={"message": "OMG you won't believe what happened today!"}
        )

    def test_our_story(self):
        """Test our story endpoint"""
        return self.run_test(
            "Our Story",
            "GET",
            "story",
            200
        )

    def test_admin_login_invalid(self):
        """Test admin login with invalid password"""
        success, _ = self.run_test(
            "Admin Login - Invalid",
            "POST",
            "admin/login",
            401,
            data={"password": "wrongpassword"}
        )
        return success

    def test_admin_login_valid(self):
        """Test admin login with valid password"""
        success, response = self.run_test(
            "Admin Login - Valid",
            "POST",
            "admin/login",
            200,
            data={"password": "IamSHADMAN"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            print(f"🔑 Admin token: {self.admin_token}")
        return success

    def test_admin_conversations(self):
        """Test admin conversations endpoint"""
        return self.run_test(
            "Admin Conversations",
            "GET",
            "admin/conversations",
            200
        )

    def test_chat_with_session(self):
        """Test chat with existing session"""
        if not self.session_id:
            print("⚠️ Skipping session test - no session ID available")
            return True
            
        return self.run_test(
            "Chat with Session",
            "POST",
            "chat",
            200,
            data={"message": "Do you remember what we talked about?", "mode": "chat", "session_id": self.session_id}
        )

    def test_error_handling(self):
        """Test error handling with invalid data"""
        success, _ = self.run_test(
            "Error Handling - Invalid Sad Flow",
            "POST",
            "sad-flow",
            422,  # Validation error expected
            data={"choice": "invalid_choice"}
        )
        return success

def main():
    print("🌟 Starting Shadow AI Companion API Tests")
    print("=" * 50)
    
    tester = ShadowAPITester()
    
    # Test sequence
    test_results = []
    
    # Basic functionality tests
    test_results.append(("Root API", tester.test_root_endpoint()))
    test_results.append(("Basic Chat", tester.test_chat_basic()))
    
    # Core feature tests
    test_results.append(("Sad Flow - Talk", tester.test_sad_flow_talk()))
    test_results.append(("Sad Flow - Hold", tester.test_sad_flow_hold()))
    test_results.append(("Remind Great", tester.test_remind_great()))
    test_results.append(("Roast Me", tester.test_roast_me()))
    test_results.append(("Share Something", tester.test_share_something()))
    test_results.append(("Our Story", tester.test_our_story()))
    
    # Session persistence test
    test_results.append(("Chat with Session", tester.test_chat_with_session()))
    
    # Admin panel tests
    test_results.append(("Admin Login Invalid", tester.test_admin_login_invalid()))
    test_results.append(("Admin Login Valid", tester.test_admin_login_valid()))
    test_results.append(("Admin Conversations", tester.test_admin_conversations()))
    
    # Error handling test
    test_results.append(("Error Handling", tester.test_error_handling()))
    
    # Print summary
    print("\n" + "=" * 50)
    print("📊 TEST SUMMARY")
    print("=" * 50)
    
    for test_name, result in test_results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status} {test_name}")
    
    print(f"\n📈 Overall: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed! Shadow AI is working perfectly.")
        return 0
    else:
        print("⚠️ Some tests failed. Check the details above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())