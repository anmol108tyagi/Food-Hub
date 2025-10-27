import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { axiosInstance } from '@/App';
import { toast } from 'sonner';
import { ChefHat, MapPin, Phone, CreditCard } from 'lucide-react';

const Checkout = ({ user, onLogout }) => {
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [formData, setFormData] = useState({
    delivery_address: '',
    phone: '',
    payment_method: 'paypal',
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    try {
      const { data } = await axiosInstance.get('/cart');
      if (data.items.length === 0) {
        navigate('/cart');
      }
      setCart(data);
    } catch (error) {
      toast.error('Failed to load cart');
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Create order
      const orderData = {
        items: cart.items,
        delivery_address: formData.delivery_address,
        phone: formData.phone,
        payment_method: formData.payment_method,
      };

      const { data: orderResponse } = await axiosInstance.post('/orders', orderData);
      const orderId = orderResponse.order_id;

      // Process payment (mock)
      try {
        await axiosInstance.post(`/orders/${orderId}/payment`);
        toast.success('Order placed successfully!');
        navigate(`/orders/${orderId}/track`);
      } catch (paymentError) {
        toast.error('Payment failed. Please try again.');
        navigate('/orders');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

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
              <Link to="/menu" className="text-gray-700 hover:text-orange-500 transition-colors font-medium">
                Menu
              </Link>
              <Link to="/orders" className="text-gray-700 hover:text-orange-500 transition-colors font-medium">
                Orders
              </Link>
              <button onClick={onLogout} className="btn-secondary text-sm px-4 py-2">
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold mb-2">
            <span className="gradient-text">Checkout</span>
          </h1>
          <p className="text-gray-600">Complete your order</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Checkout Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="card space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <MapPin className="w-4 h-4 inline mr-2" />
                  Delivery Address
                </label>
                <textarea
                  data-testid="delivery-address-input"
                  name="delivery_address"
                  value={formData.delivery_address}
                  onChange={handleChange}
                  className="input-field h-24"
                  placeholder="Enter your full delivery address"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Phone className="w-4 h-4 inline mr-2" />
                  Phone Number
                </label>
                <input
                  data-testid="phone-input"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="input-field"
                  placeholder="+1 (555) 123-4567"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <CreditCard className="w-4 h-4 inline mr-2" />
                  Payment Method
                </label>
                <select
                  data-testid="payment-method-select"
                  name="payment_method"
                  value={formData.payment_method}
                  onChange={handleChange}
                  className="input-field"
                >
                  <option value="paypal">PayPal (Demo)</option>
                  <option value="card">Credit Card (Demo)</option>
                  <option value="cash">Cash on Delivery</option>
                </select>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-800">
                  <strong>Demo Mode:</strong> Payment processing is simulated. No actual charges will be made.
                </p>
              </div>

              <button
                data-testid="place-order-button"
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <div className="spinner w-5 h-5 border-2 mr-2"></div>
                    Processing...
                  </span>
                ) : (
                  'Place Order'
                )}
              </button>
            </form>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="card sticky top-24">
              <h2 className="text-2xl font-bold mb-4">Order Summary</h2>
              <div className="space-y-3 mb-6">
                {cart.items.map((item) => (
                  <div key={item.menu_item_id} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {item.name} × {item.quantity}
                    </span>
                    <span className="font-medium">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
                <div className="border-t pt-3">
                  <div className="flex justify-between text-gray-600 mb-2">
                    <span>Subtotal</span>
                    <span>${cart.total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600 mb-3">
                    <span>Delivery Fee</span>
                    <span>$2.99</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span className="text-orange-500">
                      ${(cart.total + 2.99).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;