import { useState, useEffect } from "react";
import { API_BASE } from "../api/config";
import { useAuth } from "../context/AuthContext";
import { useLocation,useNavigate } from "react-router-dom";
import {
  Menu,
  LayoutDashboard,
  Database,
  ShoppingCart,
  CreditCard,
  FileText,
  Users,
  Building,
  Wallet,
  Layers,
  Package,
  Boxes,
  Table,
  ClipboardList,
  LogOut,
  Utensils,
  Banknote,
  Receipt,
  Factory,
  BookOpen,
  ChevronRight,
  Inbox,
  BarChart3,
} from "lucide-react";
import MenuItem from "./MenuItem";

function Layout({ children }) {
  const { username, logout, loginType, branch } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [companyName, setCompanyName] = useState("");
  const [openDropdown, setOpenDropdown] = useState(null);
  const [openSubDropdown, setOpenSubDropdown] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleDropdown = (menu) =>
    setOpenDropdown(openDropdown === menu ? null : menu);

  const toggleSubDropdown = (submenu) =>
    setOpenSubDropdown(openSubDropdown === submenu ? null : submenu);

  useEffect(() => {
    const fetchCompany = async () => {
      try {
        const response = await fetch(
          `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=company&transac=get`,
        );
        const result = await response.json();
        if (result.status === "ok" && result.data.length > 0) {
          setCompanyName(result.data[0].company_name);
        }
      } catch (err) {
        console.error("Error fetching company:", err);
      }
    };
    fetchCompany();
  }, []);

  useEffect(() => {
    setOpenDropdown(null);
    setOpenSubDropdown(null);
    setMenuOpen(false);
  }, [location.pathname]);

useEffect(() => {
  if (
    loginType === "2" &&
    (location.pathname === "/" || location.pathname === "/dashboard")
  ) {
    navigate("/products");
  }
}, [loginType, location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      const isDropdownWrapper = e.target.closest(".dropdown-wrapper");
      const isMenuItem = e.target.closest(".menu-item");
      const isMenuButton = e.target.closest(".menu-button");

      if (!isDropdownWrapper && !isMenuItem && !isMenuButton) {
        setOpenDropdown(null);
        setOpenSubDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isCashier = loginType === "3";
  const isAdmin = loginType === "2";
  const isSuperAdmin = loginType === "1";
  const isAdminOrSuper = loginType === "1" || loginType === "2";

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-blue-900 via-blue-950 to-black text-white">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-800 via-blue-900 to-black text-white shadow-2xl sticky top-0 z-50 border-b border-blue-700/50">
        <div className="flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-4">
            <span className="font-bold text-lg tracking-wide text-white">
              {companyName || "Loading..."}
            </span>
            <button
              className="md:hidden p-2 rounded hover:bg-blue-700/50 transition-colors"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <Menu size={22} />
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-2 text-sm">
            {/* CASHIER: Only Orders */}
          {isCashier && (
  <>
    <MenuItem
      icon={<ShoppingCart size={18} />}
      text="Orders"
      to="/orders"
    />

    <MenuItem
      icon={<BarChart3 size={18} />}
      text="Sales"
      to="/sales"
    />
  </>
)}


            {/* ADMIN: Restricted Navigation */}
            {isAdmin && (
              <>
                {/* ============ Master Data Dropdown ============ */}
                <div className="relative dropdown-wrapper">
                  <button
                    onClick={() => toggleDropdown("master")}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-blue-700/50 transition-all duration-200"
                  >
                    <Database size={18} />
                    <span>Master Data</span>
                    <span
                      className={`transition-transform duration-300 inline-block ${openDropdown === "master" ? "rotate-180" : ""}`}
                    >
                      ▼
                    </span>
                  </button>

                  {openDropdown === "master" && (
                    <div
                      className="absolute left-0 top-full mt-2 rounded-xl shadow-2xl z-50 border border-blue-600/40"
                      style={{
                        background:
                          "linear-gradient(135deg, #1e3a6e 0%, #1a2f5a 60%, #152244 100%)",
                        minWidth: "500px",
                      }}
                    >
                      {/* ADMIN: Operations + Ingredient Management */}
                      <div className="grid grid-cols-2">
                        {/* Column 1: OPERATIONS */}
                        <div className="p-6 border-r border-blue-600/30">
                          <p className="text-xs font-bold text-orange-400 uppercase tracking-widest mb-4 border-b border-blue-600/30 pb-2">
                            Operations
                          </p>
                          <div className="space-y-0.5">
                            <MenuItem
                              icon={<Boxes size={15} />}
                              text="Products"
                              to="/products"
                            />
                         
                          </div>
                        </div>

                        {/* Column 2: INGREDIENT MANAGEMENT */}
                        <div className="p-6">
                          <p className="text-xs font-bold text-orange-400 uppercase tracking-widest mb-4 border-b border-blue-600/30 pb-2">
                            Ingredient Management
                          </p>
                          <div className="space-y-0.5">
                            <MenuItem
                              icon={<Factory size={15} />}
                              text="Ingredient Purchase"
                              to="/ingredients-purchase"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* ============ Reports Dropdown ============ */}
                <div className="relative dropdown-wrapper">
                  <button
                    onClick={() => toggleDropdown("reports")}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-blue-700/50 transition-all duration-200"
                  >
                    <FileText size={18} />
                    <span>Reports</span>
                    <span
                      className={`transition-transform duration-300 inline-block ${openDropdown === "reports" ? "rotate-180" : ""}`}
                    >
                      ▼
                    </span>
                  </button>

        {openDropdown === "reports" && (
  <div className="absolute left-0 top-full mt-2 bg-gradient-to-b from-blue-900 to-blue-950 text-white rounded-xl shadow-2xl py-1.5 z-50 min-w-[220px] border border-blue-700/60">


    <div className="border-t border-blue-700/30 my-0.5"></div>

<MenuItem
  icon={<BarChart3 size={16} />}
  text="Sales"
  to="/sales"
/>

    <MenuItem
      icon={<BarChart3 size={16} />}
      text="Outstanding"
      to="/ingredient-outstanding"
    />

    <MenuItem
      icon={<Table size={16} />}
      text="Item Wise"
      to="/ingredient-itemwise"
    />

    <MenuItem
      icon={<ClipboardList size={16} />}
      text="Ledger"
      to="/ingredient-ledger"
    />
  </div>
)}


                </div>
              </>
            )}

            {/* SUPER ADMIN: Full Navigation */}
            {isSuperAdmin && (
              <>
                <MenuItem
                  icon={<LayoutDashboard size={18} />}
                  text="Dashboard"
                  to="/dashboard"
                />

                {/* ============ Master Data Dropdown ============ */}
                <div className="relative dropdown-wrapper">
                  <button
                    onClick={() => toggleDropdown("master")}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-blue-700/50 transition-all duration-200"
                  >
                    <Database size={18} />
                    <span>Master Data</span>
                    <span
                      className={`transition-transform duration-300 inline-block ${openDropdown === "master" ? "rotate-180" : ""}`}
                    >
                      ▼
                    </span>
                  </button>

                  {openDropdown === "master" && (
                    <div
                      className="absolute left-0 top-full mt-2 rounded-xl shadow-2xl z-50 border border-blue-600/40"
                      style={{
                        background:
                          "linear-gradient(135deg, #1e3a6e 0%, #1a2f5a 60%, #152244 100%)",
                        minWidth: "680px",
                      }}
                    >
                      {/* 3-column mega menu for SUPER ADMIN */}
                      <div className="grid grid-cols-3">
                        {/* Column 1: ADMINISTRATION */}
                        <div className="p-6 border-r border-blue-600/30">
                          <p className="text-xs font-bold text-orange-400 uppercase tracking-widest mb-4 border-b border-blue-600/30 pb-2">
                            Administration
                          </p>
                          <div className="space-y-0.5">
                            <MenuItem
                              icon={<Building size={15} />}
                              text="Company"
                              to="/company"
                            />
                            <MenuItem
                              icon={<Building size={15} />}
                              text="Branches"
                              to="/branches"
                            />
                            <MenuItem
                              icon={<Wallet size={15} />}
                              text="Payment Modes"
                              to="/payment-modes"
                            />
                            <MenuItem
                              icon={<ClipboardList size={15} />}
                              text="Accounts"
                              to="/accounts"
                            />
                            <MenuItem
                              icon={<Users size={15} />}
                              text="Logins"
                              to="/logins"
                            />
                          </div>
                        </div>

                        {/* Column 2: OPERATIONS */}
                        <div className="p-6 border-r border-blue-600/30">
                          <p className="text-xs font-bold text-orange-400 uppercase tracking-widest mb-4 border-b border-blue-600/30 pb-2">
                            Operations
                          </p>
                          <div className="space-y-0.5">
                            <MenuItem
                              icon={<Layers size={15} />}
                              text="Origins"
                              to="/origins"
                            />
                            <MenuItem
                              icon={<Layers size={15} />}
                              text="Groups"
                              to="/groups"
                            />
                            <MenuItem
                              icon={<Package size={15} />}
                              text="Items"
                              to="/items"
                            />
                            <MenuItem
                              icon={<Boxes size={15} />}
                              text="Products"
                              to="/products"
                            />
                            <MenuItem
                              icon={<Inbox size={15} />}
                              text="Issue Type"
                              to="/issue-type"
                            />
                          </div>
                        </div>

                        {/* Column 3: INGREDIENT MANAGEMENT */}
                        <div className="p-6">
                          <p className="text-xs font-bold text-orange-400 uppercase tracking-widest mb-4 border-b border-blue-600/30 pb-2">
                            Ingredient Management
                          </p>
                          <div className="space-y-0.5">
                            <MenuItem
                              icon={<Factory size={15} />}
                              text="Ingredient Purchase"
                              to="/ingredients-purchase"
                            />
                            <MenuItem
                              icon={<Inbox size={15} />}
                              text="Ingredient Issue"
                              to="/ingredients-issue"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <MenuItem
                  icon={<ShoppingCart size={18} />}
                  text="Orders"
                  to="/orders"
                />
                <MenuItem
                  icon={<Banknote size={18} />}
                  text="Payments"
                  to="/payments"
                />
                <MenuItem
                  icon={<Utensils size={18} />}
                  text="Kitchen"
                  to="/kots-by-kitchen"
                />
                <MenuItem
                  icon={<CreditCard size={18} />}
                  text="Checkout"
                  to="/checkout"
                />

                {/* ============ Reports Dropdown ============ */}
                <div className="relative dropdown-wrapper">
                  <button
                    onClick={() => toggleDropdown("reports")}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-blue-700/50 transition-all duration-200"
                  >
                    <FileText size={18} />
                    <span>Reports</span>
                    <span
                      className={`transition-transform duration-300 inline-block ${openDropdown === "reports" ? "rotate-180" : ""}`}
                    >
                      ▼
                    </span>
                  </button>

                  {openDropdown === "reports" && (
                    <div className="absolute left-0 top-full mt-2 bg-gradient-to-b from-blue-900 to-blue-950 text-white rounded-xl shadow-2xl py-1.5 z-50 min-w-[220px] border border-blue-700/60">
                      {/* SUPER ADMIN: All reports */}
                      <MenuItem
                        icon={<ClipboardList size={16} />}
                        text="KOT"
                        to="/kots"
                      />
                      <MenuItem
                        icon={<BarChart3 size={16} />}
                        text="Sales"
                        to="/sales"
                      />
                      <div className="border-t border-blue-700/30 my-0.5"></div>

                      {/* Ingredient Reports Sub-dropdown */}
                      <div className="relative">
                        <button
                          onClick={() =>
                            toggleSubDropdown("ingredientReports")
                          }
                          className="w-full flex items-center justify-between px-4 py-1.5 hover:bg-blue-800/60 transition-colors text-sm"
                        >
                          <span className="flex items-center gap-2">
                            <BookOpen size={16} />
                            Ingredient Reports
                          </span>
                          <ChevronRight
                            size={16}
                            className={`transition-transform duration-300 ${
                              openSubDropdown === "ingredientReports"
                                ? "rotate-90"
                                : ""
                            }`}
                          />
                        </button>

                        {openSubDropdown === "ingredientReports" && (
                          <div className="absolute left-full top-0 ml-1 bg-gradient-to-b from-blue-950 to-blue-900 text-white rounded-xl shadow-2xl py-1.5 z-50 min-w-[200px] border border-blue-700/60">
                            <MenuItem
                              icon={<BarChart3 size={16} />}
                              text="Outstanding"
                              to="/ingredient-outstanding"
                            />
                            <MenuItem
                              icon={<Table size={16} />}
                              text="Item Wise"
                              to="/ingredient-itemwise"
                            />
                            <MenuItem
                              icon={<ClipboardList size={16} />}
                              text="Ledger"
                              to="/ingredient-ledger"
                            />
                          </div>
                        )}
                      </div>

                      <MenuItem
                        icon={<Receipt size={16} />}
                        text="Accounts Ledger"
                        to="/accounts-ledger"
                      />
                    </div>
                  )}
                </div>
              </>
            )}
          </nav>

          {/* User Info */}
          <div className="hidden md:flex items-center gap-4 text-sm">
            <span className="opacity-90">
              {username} ({branch})
            </span>
            <button
              onClick={logout}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 px-3 py-2 rounded-lg text-sm transition-all duration-200"
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>

        {/* 🔹 Mobile Navigation */}
        {menuOpen && (
          <div className="md:hidden bg-gradient-to-b from-blue-900 to-blue-950 text-white flex flex-col space-y-1 p-4 border-t border-blue-700/50 max-h-[calc(100vh-70px)] overflow-y-auto">
            {/* CASHIER: Only Orders */}
          {isCashier && (
  <>
    <MenuItem
      icon={<ShoppingCart size={18} />}
      text="Orders"
      to="/orders"
    />

    <MenuItem
      icon={<BarChart3 size={18} />}
      text="Sales"
      to="/sales"
    />
  </>
)}

            {/* ADMIN: Restricted Navigation */}
            {isAdmin && (
              <>
                {/* Master Data Mobile */}
                <button
                  onClick={() => toggleDropdown("master")}
                  className="menu-button flex items-center justify-between px-4 py-2 rounded-lg hover:bg-blue-800/60 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Database size={18} /> Master Data
                  </span>
                  <span
                    className={`transition-transform duration-300 inline-block ${openDropdown === "master" ? "rotate-180" : ""}`}
                  >
                    ▼
                  </span>
                </button>

                {openDropdown === "master" && (
                  <div className="pl-4 space-y-1 bg-blue-800/20 rounded-lg py-2 px-2 dropdown-wrapper">
                    <p className="text-xs font-bold text-orange-400 uppercase tracking-widest px-2 py-1">
                      Operations
                    </p>
                    <MenuItem
                      icon={<Boxes size={16} />}
                      text="Products"
                      to="/products"
                    />
                    <MenuItem
                      icon={<Inbox size={16} />}
                      text="Issue Type"
                      to="/issue-type"
                    />

                    <div className="border-t border-blue-700/30 my-1"></div>
                    <p className="text-xs font-bold text-orange-400 uppercase tracking-widest px-2 py-1">
                      Ingredient Management
                    </p>
                    <MenuItem
                      icon={<Factory size={16} />}
                      text="Ingredient Purchase"
                      to="/ingredients-purchase"
                    />
                  </div>
                )}

                {/* Reports Mobile */}
                <button
                  onClick={() => toggleDropdown("reports")}
                  className="menu-button flex items-center justify-between px-4 py-2 rounded-lg hover:bg-blue-800/60 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <FileText size={18} /> Reports
                  </span>
                  <span
                    className={`transition-transform duration-300 inline-block ${openDropdown === "reports" ? "rotate-180" : ""}`}
                  >
                    ▼
                  </span>
                </button>
{openDropdown === "reports" && (
  <div className="pl-4 space-y-0.5 bg-blue-800/20 rounded-lg py-2 px-2 dropdown-wrapper">
  
    <div className="border-t border-blue-700/30 my-1"></div>

    <MenuItem
      icon={<BarChart3 size={16} />}
      text="Outstanding"
      to="/ingredient-outstanding"
    />

    <MenuItem
      icon={<Table size={16} />}
      text="Item Wise"
      to="/ingredient-itemwise"
    />

    <MenuItem
      icon={<ClipboardList size={16} />}
      text="Ledger"
      to="/ingredient-ledger"
    />
  </div>
)}
              </>
            )}

            {/* SUPER ADMIN: Full Navigation */}
            {isSuperAdmin && (
              <>
                <MenuItem
                  icon={<LayoutDashboard size={18} />}
                  text="Dashboard"
                  to="/dashboard"
                />

                {/* Master Data Mobile */}
                <button
                  onClick={() => toggleDropdown("master")}
                  className="menu-button flex items-center justify-between px-4 py-2 rounded-lg hover:bg-blue-800/60 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Database size={18} /> Master Data
                  </span>
                  <span
                    className={`transition-transform duration-300 inline-block ${openDropdown === "master" ? "rotate-180" : ""}`}
                  >
                    ▼
                  </span>
                </button>

                {openDropdown === "master" && (
                  <div className="pl-4 space-y-1 bg-blue-800/20 rounded-lg py-2 px-2 dropdown-wrapper">
                    <p className="text-xs font-bold text-orange-400 uppercase tracking-widest px-2 py-1">
                      Administration
                    </p>
                    <MenuItem
                      icon={<Building size={16} />}
                      text="Company"
                      to="/company"
                    />
                    <MenuItem
                      icon={<Building size={16} />}
                      text="Branches"
                      to="/branches"
                    />
                    <MenuItem
                      icon={<Wallet size={16} />}
                      text="Payment Modes"
                      to="/payment-modes"
                    />
                    <MenuItem
                      icon={<ClipboardList size={16} />}
                      text="Accounts"
                      to="/accounts"
                    />
                    <MenuItem
                      icon={<Users size={16} />}
                      text="Logins"
                      to="/logins"
                    />

                    <div className="border-t border-blue-700/30 my-1"></div>
                    <p className="text-xs font-bold text-orange-400 uppercase tracking-widest px-2 py-1">
                      Operations
                    </p>
                    <MenuItem
                      icon={<Layers size={16} />}
                      text="Origins"
                      to="/origins"
                    />
                    <MenuItem
                      icon={<Layers size={16} />}
                      text="Groups"
                      to="/groups"
                    />
                    <MenuItem
                      icon={<Package size={16} />}
                      text="Items"
                      to="/items"
                    />
                    <MenuItem
                      icon={<Boxes size={16} />}
                      text="Products"
                      to="/products"
                    />
                    <MenuItem
                      icon={<Inbox size={16} />}
                      text="Issue Type"
                      to="/issue-type"
                    />

                    <div className="border-t border-blue-700/30 my-1"></div>
                    <p className="text-xs font-bold text-orange-400 uppercase tracking-widest px-2 py-1">
                      Ingredient Management
                    </p>
                    <MenuItem
                      icon={<Factory size={16} />}
                      text="Ingredient Purchase"
                      to="/ingredients-purchase"
                    />
                    <MenuItem
                      icon={<Inbox size={16} />}
                      text="Ingredient Issue"
                      to="/ingredients-issue"
                    />
                  </div>
                )}

                <MenuItem
                  icon={<ShoppingCart size={18} />}
                  text="Orders"
                  to="/orders"
                />
                <MenuItem
                  icon={<Banknote size={18} />}
                  text="Payments"
                  to="/payments"
                />
                <MenuItem
                  icon={<Utensils size={18} />}
                  text="Kitchen"
                  to="/kots-by-kitchen"
                />
                <MenuItem
                  icon={<CreditCard size={18} />}
                  text="Checkout"
                  to="/checkout"
                />

                {/* Reports Mobile */}
                <button
                  onClick={() => toggleDropdown("reports")}
                  className="menu-button flex items-center justify-between px-4 py-2 rounded-lg hover:bg-blue-800/60 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <FileText size={18} /> Reports
                  </span>
                  <span
                    className={`transition-transform duration-300 inline-block ${openDropdown === "reports" ? "rotate-180" : ""}`}
                  >
                    ▼
                  </span>
                </button>

                {openDropdown === "reports" && (
                  <div className="pl-4 space-y-0.5 bg-blue-800/20 rounded-lg py-2 px-2 dropdown-wrapper">
                    {/* SUPER ADMIN: All reports */}
                    <MenuItem
                      icon={<ClipboardList size={16} />}
                      text="KOT"
                      to="/kots"
                    />
                    <MenuItem
                      icon={<BarChart3 size={16} />}
                      text="Sales"
                      to="/sales"
                    />
                    <div className="border-t border-blue-700/30 my-1"></div>

                    <button
                      onClick={() => toggleSubDropdown("ingredientReports")}
                      className="menu-button w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-blue-700/50 transition-colors text-sm"
                    >
                      <span className="flex items-center gap-2">
                        <BookOpen size={16} /> Ingredient Reports
                      </span>
                      <span
                        className={`transition-transform duration-300 inline-block ${openSubDropdown === "ingredientReports" ? "rotate-180" : ""}`}
                      >
                        ▼
                      </span>
                    </button>

                    {openSubDropdown === "ingredientReports" && (
                      <div className="pl-4 space-y-0.5 bg-blue-700/20 rounded-lg py-2 px-2 dropdown-wrapper">
                        <MenuItem
                          icon={<BarChart3 size={16} />}
                          text="Outstanding"
                          to="/ingredient-outstanding"
                        />
                        <MenuItem
                          icon={<Table size={16} />}
                          text="Item Wise"
                          to="/ingredient-itemwise"
                        />
                        <MenuItem
                          icon={<ClipboardList size={16} />}
                          text="Ledger"
                          to="/ingredient-ledger"
                        />
                      </div>
                    )}

                    <MenuItem
                      icon={<Receipt size={16} />}
                      text="Accounts Ledger"
                      to="/accounts-ledger"
                    />
                  </div>
                )}
              </>
            )}

            <button
              onClick={logout}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg mt-4 transition-all duration-200"
            >
              <LogOut size={18} /> Logout
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6 bg-blue-900/60 backdrop-blur-sm rounded-t-lg">
        {children}
      </main>
    </div>
  );
}

export default Layout;

