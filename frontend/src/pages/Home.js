import { Link } from 'react-router-dom';
import { ChefHat, ShoppingCart, MapPin, CreditCard } from 'lucide-react';

const Home = ({ user, onLogout }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-yellow-50">
      {/* Navbar */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <ChefHat className="w-8 h-8 text-orange-500" />
              <span className="text-2xl font-bold gradient-text">FoodHub</span>
            </div>
            <div className="flex items-center space-x-4">
              {user ? (
                <>
                  <Link to="/menu" className="text-gray-700 hover:text-orange-500 transition-colors font-medium">
                    Menu
                  </Link>
                  <Link to="/orders" className="text-gray-700 hover:text-orange-500 transition-colors font-medium">
                    Orders
                  </Link>
                  <Link to="/cart" className="text-gray-700 hover:text-orange-500 transition-colors font-medium">
                    <ShoppingCart className="w-5 h-5" />
                  </Link>
                  <button
                    data-testid="logout-button"
                    onClick={onLogout}
                    className="btn-secondary text-sm px-4 py-2"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/auth" className="btn-secondary text-sm px-4 py-2">
                    Login
                  </Link>
                  <Link to="/auth" className="btn-primary text-sm px-4 py-2">
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative py-20 px-4 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6 animate-fade-in">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight">
                Delicious Food
                <span className="gradient-text"> Delivered Fast</span>
              </h1>
              <p className="text-lg sm:text-xl text-gray-600 leading-relaxed">
                Order your favorite meals from top restaurants and track your delivery in real-time.
              </p>
              <div className="flex flex-wrap gap-4 pt-4">
                <Link to={user ? '/menu' : '/auth'} className="btn-primary">
                  Order Now
                </Link>
                <Link to="/menu" className="btn-secondary">
                  View Menu
                </Link>
              </div>
            </div>
            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&h=600&fit=crop"
                alt="Delicious food"
                className="rounded-3xl shadow-2xl w-full h-[500px] object-cover"
              />
              <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-2xl shadow-xl">
                <div className="flex items-center space-x-3">
                  <div className="bg-orange-100 p-3 rounded-full">
                    <ChefHat className="w-6 h-6 text-orange-500" />
                  </div>
                  <div>
                    <p className="font-bold text-lg">500+</p>
                    <p className="text-sm text-gray-600">Menu Items</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl sm:text-5xl font-bold text-center mb-16">
            Why Choose <span className="gradient-text">FoodHub</span>
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="card text-center space-y-4">
              <div className="bg-orange-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto">
                <ShoppingCart className="w-8 h-8 text-orange-500" />
              </div>
              <h3 className="text-xl font-bold">Easy Ordering</h3>
              <p className="text-gray-600">
                Browse menu, add to cart, and checkout in seconds with our intuitive interface.
              </p>
            </div>
            <div className="card text-center space-y-4">
              <div className="bg-orange-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto">
                <MapPin className="w-8 h-8 text-orange-500" />
              </div>
              <h3 className="text-xl font-bold">Real-Time Tracking</h3>
              <p className="text-gray-600">
                Track your order on the map and know exactly when it will arrive at your doorstep.
              </p>
            </div>
            <div className="card text-center space-y-4">
              <div className="bg-orange-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto">
                <CreditCard className="w-8 h-8 text-orange-500" />
              </div>
              <h3 className="text-xl font-bold">Secure Payment</h3>
              <p className="text-gray-600">
                Multiple payment options with secure processing for your peace of mind.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-orange-500 to-red-500">
        <div className="max-w-4xl mx-auto text-center text-white space-y-6">
          <h2 className="text-4xl sm:text-5xl font-bold">Ready to Order?</h2>
          <p className="text-xl opacity-90">
            Join thousands of happy customers enjoying delicious meals delivered fast.
          </p>
          <Link
            to={user ? '/menu' : '/auth'}
            className="inline-block bg-white text-orange-500 px-8 py-4 rounded-full font-bold text-lg hover:shadow-2xl transition-all hover:scale-105"
          >
            Get Started Now
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <ChefHat className="w-8 h-8 text-orange-500" />
            <span className="text-2xl font-bold">FoodHub</span>
          </div>
          <p className="text-gray-400">Delicious food delivered to your doorstep.</p>
          <p className="text-gray-500 mt-4 text-sm">© 2025 FoodHub. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;