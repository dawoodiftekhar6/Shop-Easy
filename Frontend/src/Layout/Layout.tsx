import { Outlet } from "react-router-dom";
import Header from "../Header/Header";
import Footer from "../Footer/Footer";

const Layout =()=>{
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 grid grid-col">
      <Header />

      {/* Pushes footer to bottom and shows routed pages in between */}
      <main className="grid-1 pb-20 sm:pb-0">
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          <Outlet />
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Layout;
