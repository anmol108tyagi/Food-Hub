import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { axiosInstance } from '@/App';
import { toast } from 'sonner';
import { ChefHat, MapPin, Package, Truck, CheckCircle, Clock } from 'lucide-react';

const OrderTracking = ({ user, onLogout }) => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchOrderDetails();
    const interval = setInterval(fetchOrderDetails, 10000); // Update every 10s
    return () => clearInterval(interval);
  }, [orderId]);

  const fetchOrderDetails = async () => {
    try {
      const [orderRes, trackingRes] = await Promise.all([
        axiosInstance.get(`/orders/${orderId}`),
        axiosInstance.get(`/orders/${orderId}/track`),
      ]);
      setOrder(orderRes.data);
      setTracking(trackingRes.data);
    } catch (error) {
      toast.error('Failed to load order details');
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  const statusSteps = [
    { key: 'pending', label: 'Order Placed', icon: Package },
    { key: 'preparing', label: 'Preparing', icon: ChefHat },
    { key: 'out_for_delivery', label: 'Out for Delivery', icon: Truck },
    { key: 'delivered', label: 'Delivered', icon: CheckCircle },
  ];

  const getCurrentStepIndex = () => {
    if (!order) return 0;
    return statusSteps.findIndex((step) => step.key === order.status);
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
            <span className="gradient-text">Track Order</span>
          </h1>
          <p className="text-gray-600">Order #{order?.id.slice(0, 8)}</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Order Status Timeline */}
          <div className="card">
            <h2 className="text-2xl font-bold mb-6">Order Status</h2>
            <div className="space-y-8">
              {statusSteps.map((step, index) => {
                const Icon = step.icon;
                const isActive = index <= getCurrentStepIndex();
                const isCurrent = index === getCurrentStepIndex();

                return (
                  <div key={step.key} className="flex items-center space-x-4">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        isActive
                          ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white'
                          : 'bg-gray-200 text-gray-400'
                      } ${isCurrent ? 'ring-4 ring-orange-200' : ''}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <p className={`font-semibold ${isActive ? 'text-gray-900' : 'text-gray-400'}`}>
                        {step.label}
                      </p>
                      {isCurrent && (
                        <p className="text-sm text-orange-500 flex items-center mt-1">
                          <Clock className="w-4 h-4 mr-1" />
                          {tracking?.estimated_time}
                        </p>
                      )}
                    </div>
                    {isActive && <CheckCircle className="w-6 h-6 text-green-500" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mock Map */}
          <div className="space-y-6">
            <div className="card">
              <h2 className="text-2xl font-bold mb-4">Delivery Location</h2>
              <div
                data-testid="mock-map"
                className="bg-gradient-to-br from-blue-100 to-blue-200 rounded-xl h-80 flex items-center justify-center relative overflow-hidden"
              >
                {/* Mock map visual */}
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute top-10 left-10 w-20 h-20 bg-green-500 rounded-full"></div>
                  <div className="absolute top-40 right-20 w-16 h-16 bg-blue-500 rounded-full"></div>
                  <div className="absolute bottom-20 left-1/3 w-24 h-24 bg-purple-500 rounded-full"></div>
                </div>

                {/* Delivery marker */}
                <div className="relative z-10 text-center">
                  <div className="bg-white p-4 rounded-full shadow-2xl mb-4 inline-block animate-bounce">
                    <Truck className="w-12 h-12 text-orange-500" />
                  </div>
                  <div className="bg-white px-6 py-3 rounded-full shadow-lg">
                    <p className="font-bold text-gray-800">On the way!</p>
                    <p className="text-sm text-gray-600">
                      Lat: {tracking?.delivery_location?.lat?.toFixed(4)}, Lng:{' '}
                      {tracking?.delivery_location?.lng?.toFixed(4)}
                    </p>
                  </div>
                </div>

                {/* Mock route line */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 1 }}>
                  <path
                    d="M 50 50 Q 150 100, 250 200"
                    stroke="#FF6B35"
                    strokeWidth="3"
                    fill="none"
                    strokeDasharray="10,5"
                  />
                </svg>
              </div>
            </div>

            {/* Delivery Details */}
            <div className="card">
              <h3 className="font-bold text-lg mb-3">Delivery Details</h3>
              <div className="space-y-2">
                <div className="flex items-start">
                  <MapPin className="w-5 h-5 text-orange-500 mr-2 mt-0.5" />
                  <div>
                    <p className="font-medium">Delivery Address</p>
                    <p className="text-sm text-gray-600">{order?.delivery_address}</p>
                  </div>
                </div>
                <div className="flex items-start">
                  <Clock className="w-5 h-5 text-orange-500 mr-2 mt-0.5" />
                  <div>
                    <p className="font-medium">Estimated Time</p>
                    <p className="text-sm text-gray-600">{tracking?.estimated_time}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="card">
              <h3 className="font-bold text-lg mb-3">Order Summary</h3>
              <div className="space-y-2">
                {order?.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {item.name} × {item.quantity}
                    </span>
                    <span className="font-medium">${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
                <div className="border-t pt-2 flex justify-between font-bold">
                  <span>Total</span>
                  <span className="text-orange-500">${order?.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderTracking;