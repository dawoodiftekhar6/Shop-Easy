import { Routes, Route, Navigate } from "react-router-dom";
import Header from "./Header/Header";
import Home from "./Hero Section/Home";
import Shop from "./Hero Section/Shop";
import Footer from "./Footer/Footer";
import Cart from "./Hero Section/Cart";
import About from "./Hero Section/About";
import Contact from "./Hero Section/Contact";
import Wishlist from "./Hero Section/WishList";
import Login from "./Login/Login";
import ProductDetails from "./Hero Section/ProductDetails";
import SignUp from "./Login/Signup";
import OrderTracker from "./Hero Section/OrderTracker";
import MyOrders from "./Hero Section/MyOrders";
import UserDashboard from "./Hero Section/UserDashboard";
import ItemReviews from "./Hero Section/ItemReviews";
import HelpCenter from "./Hero Section/HelpCenter";
import BuyNow from "./Hero Section/BuyNow";
import ReturnOrder from "./Hero Section/ReturnOrder";
import Deals from "./Hero Section/Deals";
import NewArrivals from "./Hero Section/NewArrivals";
import BestSellers from "./Hero Section/BestSellers";

const App = () => {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <Header />

      <main className="min-w-0 flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/today-deals" element={<Navigate to="/deals" replace />} />
          <Route path="/new-arrivals" element={<NewArrivals />} />
          <Route path="/best-sellers" element={<BestSellers />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/shop/:id" element={<ProductDetails />} />
          <Route path="/product/:id" element={<ProductDetails />} />

          {/* ✅ Buy Now page */}
          <Route path="/checkout/buy-now/:productId" element={<BuyNow />} />

          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/account" element={<UserDashboard />} />
          <Route path="/dashboard" element={<Navigate to="/account" replace />} />
          <Route path="/orders" element={<MyOrders />} />
          <Route path="/orders/:orderId/tracker" element={<OrderTracker />} />
          <Route path="/orders/:orderId/return" element={<ReturnOrder />} />
          <Route path="/reviews" element={<ItemReviews />} />
          <Route path="/help" element={<HelpCenter />} />
          <Route path="/signUp" element={<Navigate to="/signup" replace />} />
        </Routes>
      </main>

      {/* Hide footer on mobile, show on md and above */}
      <div className="hidden md:block">
        <Footer />
      </div>
    </div>
  );
};

export default App;
