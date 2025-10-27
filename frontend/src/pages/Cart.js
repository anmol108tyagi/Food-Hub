import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { axiosInstance } from '@/App';
import { toast } from 'sonner';
import { ChefHat, ShoppingCart, Trash2, ArrowRight } from 'lucide-react';

const Cart = ({ user, onLogout }) => {
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    try {
      const { data } = await axiosInstance.get('/cart');
      setCart(data);
    } catch (error) {
      toast.error('Failed to load cart');
    } finally {
      setLoading(false);
    }
  };

  const removeItem = async (itemId) => {
    try {
      const { data } = await axiosInstance.delete(`/cart/remove/${itemId}`);
      setCart(data);
      toast.success('Item removed from cart');
    } catch (error) {
      toast.error('Failed to remove item');
    }
  };

  const clearCart = async () => {
    try {
      await axiosInstance.delete('/cart/clear');
      setCart({ items: [], total: 0 });
      toast.success('Cart cleared');
    } catch (error) {
      toast.error('Failed to clear cart');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50">
      {/* Navbar */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center space-x-2">
              <ChefHat className="w-8 h-8 text-orange-500" />
              <span className="text-2xl font-bold gradient-text">FoodHub</span>
            </Link>
            <div className="flex items-center space-x-6">
              <Link
                to="/menu"
                className="text-gray-700 hover:text-orange-500 transition-colors font-medium"
              >
                Menu
              </Link>
              <Link
                to="/orders"
                className="text-gray-700 hover:text-orange-500 transition-colors font-medium"
              >
                Orders
              </Link>
              <Link
                to="/cart"
                className="text-orange-500 font-semibold border-b-2 border-orange-500 pb-1"
              >
                <ShoppingCart className="w-6 h-6" />
              </Link>
              <button
                onClick={onLogout}
                className="btn-secondary text-sm px-4 py-2"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-4xl sm:text-5xl font-bold mb-2">
              Your <span className="gradient-text">Cart</span>
            </h1>
            <p className="text-gray-600">{cart.items.length} items</p>
          </div>
          {cart.items.length > 0 && (
            <button
              data-testid="clear-cart-button"
              onClick={clearCart}
              className="text-red-500 hover:text-red-600 font-medium flex items-center space-x-2"
            >
              <Trash2 className="w-5 h-5" />
              <span>Clear Cart</span>
            </button>
          )}
        </div>

        {cart.items.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingCart className="w-24 h-24 mx-auto text-gray-300 mb-4" />
            <h2 className="text-2xl font-bold text-gray-700 mb-2">Your cart is empty</h2>
            <p className="text-gray-500 mb-6">Add some delicious items to get started!</p>
            <Link to="/menu" className="btn-primary">
              Browse Menu
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {cart.items.map((item) => (
                <div
                  key={item.menu_item_id}
                  data-testid={`cart-item-${item.menu_item_id}`}
                  className="card flex items-center space-x-4"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-24 h-24 object-cover rounded-xl"
                  />
                  <div className="flex-1">
                    <h3 className="font-bold text-lg">{item.name}</h3>
                    <p className="text-gray-600">
                      ${item.price.toFixed(2)} × {item.quantity}
                    </p>
                    <p className="font-bold text-orange-500">
                      ${(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                  <button
                    data-testid={`remove-item-${item.menu_item_id}`}
                    onClick={() => removeItem(item.menu_item_id)}
                    className="text-red-500 hover:text-red-600 p-2"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="card sticky top-24">
                <h2 className="text-2xl font-bold mb-4">Order Summary</h2>
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>${cart.total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery Fee</span>
                    <span>$2.99</span>
                  </div>
                  <div className="border-t pt-3 flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span className="text-orange-500">
                      ${(cart.total + 2.99).toFixed(2)}
                    </span>
                  </div>
                </div>
                <button
                  data-testid="proceed-to-checkout"
                  onClick={() => navigate('/checkout')}
                  className="w-full btn-primary py-3 flex items-center justify-center space-x-2"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;