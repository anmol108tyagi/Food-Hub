import requests
import sys
import json
from datetime import datetime

class FoodDeliveryAPITester:
    def __init__(self, base_url="https://meals-on-wheels-3.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, auth_required=False):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if auth_required and self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json()
                    error_msg += f" - {error_detail}"
                except:
                    error_msg += f" - {response.text[:200]}"
                
                self.log_test(name, False, error_msg)
                return False, {}

        except requests.exceptions.RequestException as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, {}

    def test_seed_data(self):
        """Seed menu data"""
        return self.run_test("Seed Menu Data", "POST", "seed", 200)

    def test_register(self):
        """Test user registration"""
        test_user_data = {
            "name": f"Test User {datetime.now().strftime('%H%M%S')}",
            "email": f"test_{datetime.now().strftime('%H%M%S')}@foodhub.com",
            "password": "testpass123"
        }
        
        success, response = self.run_test(
            "User Registration", "POST", "auth/register", 200, test_user_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   Token obtained: {self.token[:20]}...")
            return True, test_user_data
        return False, {}

    def test_login(self, user_data):
        """Test user login"""
        login_data = {
            "email": user_data["email"],
            "password": user_data["password"]
        }
        
        success, response = self.run_test(
            "User Login", "POST", "auth/login", 200, login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_get_me(self):
        """Test get current user"""
        return self.run_test("Get Current User", "GET", "auth/me", 200, auth_required=True)

    def test_get_menu(self):
        """Test get menu items"""
        success, response = self.run_test("Get Menu Items", "GET", "menu", 200)
        if success and isinstance(response, list) and len(response) > 0:
            self.menu_items = response
            print(f"   Found {len(response)} menu items")
            return True
        return False

    def test_get_categories(self):
        """Test get menu categories"""
        success, response = self.run_test("Get Menu Categories", "GET", "menu/categories", 200)
        if success and 'categories' in response:
            print(f"   Found categories: {response['categories']}")
            return True
        return False

    def test_get_cart(self):
        """Test get cart (should be empty initially)"""
        return self.run_test("Get Cart", "GET", "cart", 200, auth_required=True)

    def test_add_to_cart(self):
        """Test add item to cart"""
        if not hasattr(self, 'menu_items') or not self.menu_items:
            self.log_test("Add to Cart", False, "No menu items available")
            return False
            
        item = self.menu_items[0]
        cart_data = {
            "menu_item_id": item['id'],
            "quantity": 2
        }
        
        success, response = self.run_test(
            "Add Item to Cart", "POST", "cart/add", 200, cart_data, auth_required=True
        )
        
        if success:
            self.cart_item_id = item['id']
            return True
        return False

    def test_get_cart_with_items(self):
        """Test get cart with items"""
        success, response = self.run_test("Get Cart with Items", "GET", "cart", 200, auth_required=True)
        if success and 'items' in response and len(response['items']) > 0:
            print(f"   Cart has {len(response['items'])} items, total: ${response.get('total', 0)}")
            return True
        return False

    def test_create_order(self):
        """Test create order"""
        if not hasattr(self, 'menu_items') or not self.menu_items:
            self.log_test("Create Order", False, "No menu items available")
            return False
            
        item = self.menu_items[0]
        order_data = {
            "items": [{
                "menu_item_id": item['id'],
                "name": item['name'],
                "price": item['price'],
                "quantity": 1
            }],
            "delivery_address": "123 Test Street, Test City, TC 12345",
            "phone": "+1234567890",
            "payment_method": "paypal"
        }
        
        success, response = self.run_test(
            "Create Order", "POST", "orders", 200, order_data, auth_required=True
        )
        
        if success and 'order_id' in response:
            self.order_id = response['order_id']
            print(f"   Order created with ID: {self.order_id}")
            return True
        return False

    def test_process_payment(self):
        """Test process payment (mock)"""
        if not hasattr(self, 'order_id'):
            self.log_test("Process Payment", False, "No order ID available")
            return False
            
        success, response = self.run_test(
            "Process Payment", "POST", f"orders/{self.order_id}/payment", 200, auth_required=True
        )
        return success

    def test_get_orders(self):
        """Test get user orders"""
        success, response = self.run_test("Get Orders", "GET", "orders", 200, auth_required=True)
        if success and isinstance(response, list):
            print(f"   Found {len(response)} orders")
            return True
        return False

    def test_get_order_details(self):
        """Test get specific order details"""
        if not hasattr(self, 'order_id'):
            self.log_test("Get Order Details", False, "No order ID available")
            return False
            
        return self.run_test("Get Order Details", "GET", f"orders/{self.order_id}", 200, auth_required=True)

    def test_track_order(self):
        """Test order tracking"""
        if not hasattr(self, 'order_id'):
            self.log_test("Track Order", False, "No order ID available")
            return False
            
        success, response = self.run_test("Track Order", "GET", f"orders/{self.order_id}/track", 200, auth_required=True)
        if success and 'delivery_location' in response:
            print(f"   Tracking info: Status={response.get('status')}, Location={response.get('delivery_location')}")
            return True
        return False

    def test_remove_from_cart(self):
        """Test remove item from cart"""
        if not hasattr(self, 'cart_item_id'):
            self.log_test("Remove from Cart", False, "No cart item ID available")
            return False
            
        return self.run_test("Remove from Cart", "DELETE", f"cart/remove/{self.cart_item_id}", 200, auth_required=True)

    def test_clear_cart(self):
        """Test clear cart"""
        return self.run_test("Clear Cart", "DELETE", "cart/clear", 200, auth_required=True)

    def run_all_tests(self):
        """Run all API tests in sequence"""
        print("🚀 Starting Food Delivery API Tests")
        print(f"🌐 Base URL: {self.base_url}")
        print("=" * 60)

        # Test sequence
        test_sequence = [
            ("Seed Data", self.test_seed_data),
            ("User Registration", self.test_register),
            ("Get Menu", self.test_get_menu),
            ("Get Categories", self.test_get_categories),
            ("Get Current User", self.test_get_me),
            ("Get Empty Cart", self.test_get_cart),
            ("Add to Cart", self.test_add_to_cart),
            ("Get Cart with Items", self.test_get_cart_with_items),
            ("Create Order", self.test_create_order),
            ("Process Payment", self.test_process_payment),
            ("Get Orders", self.test_get_orders),
            ("Get Order Details", self.test_get_order_details),
            ("Track Order", self.test_track_order),
            ("Remove from Cart", self.test_remove_from_cart),
            ("Clear Cart", self.test_clear_cart),
        ]

        user_data = {}
        
        for test_name, test_func in test_sequence:
            try:
                if test_name == "User Registration":
                    success, user_data = test_func()
                elif test_name == "User Login" and user_data:
                    success = self.test_login(user_data)
                else:
                    success = test_func()
                    
                if not success and test_name in ["Seed Data", "User Registration", "Get Menu"]:
                    print(f"\n❌ Critical test '{test_name}' failed. Stopping tests.")
                    break
                    
            except Exception as e:
                self.log_test(test_name, False, f"Exception: {str(e)}")

        # Print final results
        print("\n" + "=" * 60)
        print("📊 TEST RESULTS SUMMARY")
        print("=" * 60)
        print(f"✅ Tests Passed: {self.tests_passed}")
        print(f"❌ Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"📈 Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        # Show failed tests
        failed_tests = [r for r in self.test_results if not r['success']]
        if failed_tests:
            print(f"\n❌ Failed Tests ({len(failed_tests)}):")
            for test in failed_tests:
                print(f"   • {test['test']}: {test['details']}")

        return self.tests_passed == self.tests_run

def main():
    tester = FoodDeliveryAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())