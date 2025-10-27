import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { axiosInstance } from '@/App';
import { toast } from 'sonner';
import { ChefHat, ShoppingCart, Plus, Search } from 'lucide-react';

const Menu = ({ user, onLogout }) => {
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Seed data first
      await axiosInstance.post('/seed');
      
      // Fetch menu and categories
      const [menuRes, categoriesRes, cartRes] = await Promise.all([
        axiosInstance.get('/menu'),
        axiosInstance.get('/menu/categories'),
        axiosInstance.get('/cart'),
      ]);

      setMenuItems(menuRes.data);
      setCategories(['All', ...categoriesRes.data.categories]);
      setCartCount(cartRes.data.items?.length || 0);
    } catch (error) {
      toast.error('Failed to load menu');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (item) => {
    try {
      await axiosInstance.post('/cart/add', {
        menu_item_id: item.id,
        quantity: 1,
      });
      setCartCount((prev) => prev + 1);
      toast.success(`${item.name} added to cart!`);
    } catch (error) {
      toast.error('Failed to add item to cart');
    }
  };

  const filteredItems = menuItems.filter((item) => {
    const matchesCategory =
      selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch = item.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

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
                className="text-orange-500 font-semibold border-b-2 border-orange-500 pb-1"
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
                data-testid="cart-icon"
                to="/cart"
                className="relative text-gray-700 hover:text-orange-500 transition-colors"
              >
                <ShoppingCart className="w-6 h-6" />
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-orange-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                    {cartCount}
                  </span>
                )}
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">
            Our <span className="gradient-text">Menu</span>
          </h1>
          <p className="text-gray-600 text-lg">Choose from our delicious selection</p>
        </div>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              data-testid="search-input"
              type="text"
              placeholder="Search for dishes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-12"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="flex flex-wrap gap-3 mb-8">
          {categories.map((category) => (
            <button
              key={category}
              data-testid={`category-${category.toLowerCase()}`}
              onClick={() => setSelectedCategory(category)}
              className={`px-6 py-2 rounded-full font-medium transition-all ${
                selectedCategory === category
                  ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg'
                  : 'bg-white text-gray-700 hover:shadow-md'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Menu Items Grid */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="spinner"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredItems.map((item) => (
              <div key={item.id} data-testid={`menu-item-${item.id}`} className="card group">
                <div className="relative overflow-hidden rounded-xl mb-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute top-2 right-2 bg-white px-3 py-1 rounded-full font-bold text-orange-500">
                    ${item.price.toFixed(2)}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start justify-between">
                    <h3 className="font-bold text-lg">{item.name}</h3>
                  </div>
                  <p className="text-gray-600 text-sm line-clamp-2">
                    {item.description}
                  </p>
                  <div className="pt-2">
                    <button
                      data-testid={`add-to-cart-${item.id}`}
                      onClick={() => addToCart(item)}
                      className="w-full btn-primary py-2 flex items-center justify-center space-x-2"
                    >
                      <Plus className="w-5 h-5" />
                      <span>Add to Cart</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {filteredItems.length === 0 && !loading && (
          <div className="text-center py-20">
            <p className="text-gray-500 text-lg">No items found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Menu;