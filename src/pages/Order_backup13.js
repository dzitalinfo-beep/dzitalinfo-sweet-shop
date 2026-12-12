import React, { useState, useEffect, useRef } from "react";
import { API_BASE } from "../api/config";
import Layout from "../components/Layout";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Orders() {
  const { username, branch } = useAuth();
  const navigate = useNavigate();
  const searchRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [kotItems, setKotItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [processing, setProcessing] = useState(false);
  const [paymentModes, setPaymentModes] = useState([]);
  const [selectedPaymentMode, setSelectedPaymentMode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [showKotDetails, setShowKotDetails] = useState(false);
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [isParcel, setIsParcel] = useState(0); // 🔥 NEW: Parcel toggle (0 or 1)

  const [theme, setTheme] = useState("light"); // Default light theme
  // Near your other useState hooks
const [customerName, setCustomerName] = useState("");
const [customerMobile, setCustomerMobile] = useState("");
const [whatsappSms, setWhatsappSms] = useState(false); // Default to false (No)

  const orderRef = Date.now().toString();

  const themeClasses =
    theme === "light"
      ? {
          pageBg: "bg-gray-100 text-gray-900 font-bold",
          menuBg: "bg-white/80 font-bold",
          itemBg: "bg-gray-300 hover:bg-gray-400 font-bold",
          itemText: "text-black font-bold",
          selectedCategory: "bg-orange-500 text-black font-bold",
          kotBg: "bg-white/80 font-bold",
          inputBg: "bg-white/60 border-gray-400 text-gray-900 font-bold",
          buttonBg: "bg-gray-600 text-white font-bold",
          paymentActive: "bg-gray-600 border-gray-500 text-white font-bold",
          paymentInactive:
            "bg-white/60 border-gray-400 hover:bg-gray-300 text-gray-900 font-bold",
        }
      : {
          pageBg: "bg-black text-white font-bold",
          menuBg: "bg-black/70 font-bold",
          itemBg: "bg-blue-950 hover:bg-blue-800 font-bold",
          itemText: "text-white font-bold",
          selectedCategory: "bg-orange-500 text-black font-bold",
          kotBg: "bg-black/70 font-bold",
          inputBg: "bg-black/60 border-gray-700 text-white font-bold",
          buttonBg: "bg-blue-700 text-white font-bold",
          paymentActive: "bg-blue-700 border-blue-500 text-white font-bold",
          paymentInactive:
            "bg-black/60 border-gray-600 hover:bg-blue-800 text-white font-bold",
        };

  const safeFetch = async (url) => {
    try {
      const res = await fetch(url);
      const text = await res.text();
      return text ? JSON.parse(text) : [];
    } catch {
      return [];
    }
  };

  // Fetch tables and auto-select "TAKE OVER"
  const fetchTables = async () => {
    try {
      const res = await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=get_active_table&transac=get&condition=get_status_active_tables&branch=${branch}`,
      );
      const data = await res.json();

      const mappedTables = data.map((t, idx) => ({
        id: idx + 1,
        name: t.table_name,
        seats: 4,
        status: t.table_booked_status === "1" ? "Occupied" : "Available",
      }));

      setTables(mappedTables);

      const defaultTable =
        mappedTables.find((t) => t.name === "TAKE OVER") ||
        mappedTables.find((t) => t.status === "Available") ||
        mappedTables[0];

      if (defaultTable) setSelectedTable(defaultTable);
    } catch (err) {
      console.error("Error fetching tables:", err);
    }
  };

  useEffect(() => {
    fetchTables();
  }, [branch]);

  /* ---------------- FETCH ---------------- */
  useEffect(() => {
    safeFetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=groups&transac=get&branch=${branch}`,
    ).then(setCategories);
    safeFetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=items&transac=get&branch=${branch}`,
    ).then(setItems);
    safeFetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=payment_modes&transac=get`,
    ).then((data) => {
      setPaymentModes(data);
      if (data.length) setSelectedPaymentMode(data[0].name);
    });
  }, [branch]);

  useEffect(() => {
    searchRef.current?.focus();
  }, [selectedCategory]);

  /* ---------------- LOGIC ---------------- */
  const filteredItems = searchTerm
    ? items.filter((i) =>
        i.item_name.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    : selectedCategory
      ? items.filter((i) => i.group === selectedCategory.item_name)
      : items;

  const addItem = (item) => {
    setSelectedItemId(item.id); // 🔥 highlight selected item
    const exist = kotItems.find((i) => i.id === item.id);
    if (exist) {
      setKotItems(
        kotItems.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i)),
      );
    } else {
      setKotItems([
        ...kotItems,
        { id: item.id, name: item.item_name, price: item.item_price, qty: 1 },
      ]);
    }
    // ✅ Clear search & focus back to input
    setSearchTerm("");
    if (searchRef.current) {
      searchRef.current.focus();
    }
  };

  const inc = (i) =>
    setKotItems(
      kotItems.map((x) => (x.id === i.id ? { ...x, qty: x.qty + 1 } : x)),
    );
  const dec = (i) =>
    setKotItems(
      kotItems
        .map((x) => (x.id === i.id ? { ...x, qty: x.qty - 1 } : x))
        .filter((x) => x.qty > 0),
    );

  const subTotal = kotItems.reduce((a, i) => a + i.qty * Number(i.price), 0);
  const discountAmt = discountPercent ? (subTotal * discountPercent) / 100 : 0;
  const finalAmount = subTotal - discountAmt;



  
  const finalize = async () => {

    let finalTableName = selectedTable?.name;

if (isParcel === 1) {
  const diningTable =
    tables.find((t) => t.name.toLowerCase().includes("take")) ||
    selectedTable;
  finalTableName = diningTable?.name;
}

if (isParcel === 2) {
  const retailTable =
    tables.find((t) => t.name.toLowerCase().includes("retail")) ||
    selectedTable;
  finalTableName = retailTable?.name;
}

console.log("Final Table Sent:", finalTableName);

  if (!kotItems.length) return alert("Add items");
if (!selectedTable) return alert("Please select a table");
if (isParcel === 0) return alert("Please select Dinning Order or Retail Sale");


    setProcessing(true);

    try {


      
      await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=insert_kot&username=${username}&branch=${branch}&order_ref=${orderRef}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            kotItems.map((i) => ({
              item_name: i.name,
              item_qty: i.qty,
              item_price: i.price,
              payment_mode: selectedPaymentMode,
              invoice_disc_per: discountPercent,
              branch,
table_name: finalTableName,
              is_parcel: isParcel, // 🔥 NEW: Send parcel status
              // 🔥 NEW: Pass customer details
        customerName: customerName,
        customerMobile: customerMobile,
            })),
          ),
        },
      );

      navigate("/checkout", {
        state: {
tableName: finalTableName,
          orderRef,
          autoPrint: true,
          isParcel,
    // 🔥 Add these two lines:
    customerName: customerName, 
    customerMobile: customerMobile,
    sendWhatsapp: whatsappSms, // 🔥 NEW
        },
      });
    } catch (err) {
      console.error(err);
    } finally {
      setProcessing(false);
    }
  };


  const selectTableByOrderType = (type) => {
  if (!tables.length) return;

  if (type === 1) {
    const diningTable =
      tables.find((t) => t.name.toLowerCase().includes("take")) ||
      tables.find((t) => t.status === "Available");

    if (diningTable) setSelectedTable(diningTable);
  }

  if (type === 2) {
    const retailTable =
      tables.find((t) => t.name.toLowerCase().includes("retail")) ||
      tables.find((t) => t.name.toLowerCase().includes("sale"));

    if (retailTable) setSelectedTable(retailTable);
  }
};


  /* ---------------- UI ---------------- */
  return (
    <Layout>
      <div
        className={`min-h-screen grid grid-cols-1 md:grid-cols-12 gap-3 p-3 ${themeClasses.pageBg}`}
      >
        {/* MENU LEFT */}
        <div
          className={`hidden md:block md:col-span-3 p-3 rounded ${themeClasses.menuBg}`}
        >
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="block md:hidden px-6 py-3 m-4 rounded bg-orange-500 text-white font-bold"
          >
            Switch to {theme === "light" ? "Navy Blue" : "Light"} Theme
          </button>

          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c)}
              className={`w-full text-left px-3 py-2 mb-2 rounded text-sm transition ${
                selectedCategory?.id === c.id
                  ? themeClasses.selectedCategory
                  : themeClasses.itemBg
              }`}
            >
              {c.item_name}
            </button>
          ))}
        </div>

        {/* MOBILE MENU */}
        <div className="md:hidden flex overflow-x-auto gap-2 mb-3">
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="hidden md:block px-6 py-3 m-4 rounded bg-orange-500 text-white font-bold"
          >
            Switch to {theme === "light" ? "Navy Blue" : "Light"} Theme
          </button>

          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c)}
              className={`flex-shrink-0 px-3 py-1 rounded text-sm transition ${
                selectedCategory?.id === c.id
                  ? themeClasses.selectedCategory
                  : themeClasses.itemBg
              }`}
            >
              {c.item_name}
            </button>
          ))}
        </div>

        {/* ITEMS */}
        <div className="md:col-span-6 flex flex-col gap-3">
          <div className="sticky top-0 z-10 bg-inherit">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border rounded"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => addItem(item)}
                className={`p-1 rounded cursor-pointer transition
                  ${
                    selectedItemId === item.id
                      ? "bg-orange-500"
                      : themeClasses.itemBg
                  }`}
              >
                <p
                  className={`text-sm md:text-base font-bold ${themeClasses.itemText}`}
                >
                  {item.item_name}
                </p>
                <p
                  className={`text-xs md:text-sm font-bold ${themeClasses.itemText}`}
                >
                  ₹{Number(item.item_price).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* KOT DESKTOP */}
        <div
          className={`hidden md:block md:col-span-3 p-4 rounded ${themeClasses.kotBg}`}
        >
          <h2 className="font-bold mb-3 text-lg">KOT</h2>

          {kotItems.map((i) => (
            <div
              key={i.id}
              className="flex justify-between items-center mb-2 font-bold"
            >
              <span className="text-sm md:text-base font-bold">{i.name}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => dec(i)}
                  className="w-7 h-7 rounded-full bg-red-600 text-white font-bold flex items-center justify-center"
                >
                  −
                </button>
                <span className="text-sm md:text-base font-bold">{i.qty}</span>
                <button
                  onClick={() => inc(i)}
                  className="w-7 h-7 rounded-full bg-green-600 text-white font-bold flex items-center justify-center"
                >
                  +
                </button>
              </div>
            </div>
          ))}

          <hr className="my-3 border-gray-600" />

          {/* 🔥 PARCEL BUTTON SECTION - DESKTOP - SIMPLIFIED */}
<div className="mb-4 space-y-2">
  <button
onClick={() => {
  setIsParcel(1);
  selectTableByOrderType(1);
}}
    className={`w-full py-3 px-3 rounded font-bold text-sm transition transform ${
      isParcel === 1
        ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white border-2 border-purple-700 shadow-lg scale-105"
        : "bg-gray-400 text-white border-2 border-gray-500 hover:bg-gray-500"
    }`}
  >
    Dinning 
  </button>

  <button
onClick={() => {
  setIsParcel(2);
  selectTableByOrderType(2);
}}
    className={`w-full py-3 px-3 rounded font-bold text-sm transition transform ${
      isParcel === 2
        ? "bg-gradient-to-r from-green-600 to-emerald-600 text-white border-2 border-green-700 shadow-lg scale-105"
        : "bg-gray-400 text-white border-2 border-gray-500 hover:bg-gray-500"
    }`}
  >
    Retail Sale
  </button>
</div>

          <p className="text-sm font-bold mb-2">Payment Mode</p>
          <div className="flex flex-wrap gap-2 mb-3">
            {paymentModes.map((p) => (
              <div
                key={p.id}
                onClick={() => setSelectedPaymentMode(p.name)}
                className={`cursor-pointer px-3 py-1 rounded border text-sm transition ${selectedPaymentMode === p.name ? themeClasses.paymentActive : themeClasses.paymentInactive}`}
              >
                {p.name}
              </div>
            ))}
          </div>

          <p className="text-sm mb-1 font-bold">
            Subtotal: ₹{subTotal.toFixed(2)}
          </p>

          <input
            type="number"
            value={discountPercent}
            onChange={(e) => setDiscountPercent(e.target.value)}
            placeholder="Discount %"
            className={`w-full p-2 mb-2 rounded ${themeClasses.inputBg}`}
          />
          
          <div className="space-y-2 mb-3">
  <input
    type="text"
    placeholder="Customer Name"
    value={customerName}
    onChange={(e) => setCustomerName(e.target.value)}
    className={`w-full p-2 rounded text-sm ${themeClasses.inputBg}`}
  />
  <input
    type="text"
    placeholder="Mobile Number"
    value={customerMobile}
    onChange={(e) => setCustomerMobile(e.target.value)}
    className={`w-full p-2 rounded text-sm ${themeClasses.inputBg}`}
  />
</div>
<div className="flex items-center gap-2 mb-3">
  <input
    type="checkbox"
    id="whatsappToggle"
    checked={whatsappSms}
    onChange={(e) => setWhatsappSms(e.target.checked)}
    className="w-4 h-4 cursor-pointer"
  />
  <label htmlFor="whatsappToggle" className={`text-sm font-bold ${themeClasses.itemText}`}>
    Send WhatsApp Bill?
  </label>
</div>
          <button
            disabled={processing}
            onClick={finalize}
            className={`w-full p-3 rounded font-bold ${themeClasses.buttonBg}`}
          >
            Finalize & Pay ₹{finalAmount.toFixed(2)}
          </button>
        </div>

        {/* MOBILE CART BAR */}
        {kotItems.length > 0 && (
          <div
            className={`fixed bottom-0 left-0 right-0 md:hidden p-3 ${themeClasses.kotBg}`}
          >
            <button
              onClick={() => setShowKotDetails(true)}
              className={`w-full py-3 rounded font-bold ${themeClasses.buttonBg}`}
            >
              View Order ₹{finalAmount.toFixed(2)}
            </button>
          </div>
        )}

        {/* MOBILE KOT PANEL */}
        {showKotDetails && (
          <div className="fixed inset-0 bg-black/80 z-50 flex flex-col md:hidden">
            <div
              className={`rounded-t-2xl p-4 max-h-[85vh] overflow-y-auto ${themeClasses.kotBg}`}
            >
              <div className="flex justify-between mb-3 font-bold">
                <h2 className="font-bold text-lg">Order</h2>
                <button onClick={() => setShowKotDetails(false)}>✕</button>
              </div>

              {kotItems.map((i) => (
                <div key={i.id} className="flex justify-between mb-2 font-bold">
                  <span className="text-sm md:text-base font-bold">
                    {i.name}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => dec(i)}
                      className="w-7 h-7 rounded-full bg-red-600 text-white font-bold flex items-center justify-center"
                    >
                      −
                    </button>
                    <span className="text-sm md:text-base font-bold">
                      {i.qty}
                    </span>
                    <button
                      onClick={() => inc(i)}
                      className="w-7 h-7 rounded-full bg-green-600 text-white font-bold flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}

              <hr className="my-3 border-gray-600" />

              {/* 🔥 PARCEL BUTTON SECTION - MOBILE - SIMPLIFIED */}
             <div className="mb-4 space-y-2">
  <button
onClick={() => {
  setIsParcel(1);
  selectTableByOrderType(1);
}}
    className={`w-full py-3 px-3 rounded font-bold text-sm transition transform ${
      isParcel === 1
        ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white border-2 border-purple-700 shadow-lg scale-105"
        : "bg-gray-400 text-white border-2 border-gray-500 hover:bg-gray-500"
    }`}
  >
    Parcel Order
  </button>

  <button
onClick={() => {
  setIsParcel(2);
  selectTableByOrderType(2);
}}
    className={`w-full py-3 px-3 rounded font-bold text-sm transition transform ${
      isParcel === 2
        ? "bg-gradient-to-r from-green-600 to-emerald-600 text-white border-2 border-green-700 shadow-lg scale-105"
        : "bg-gray-400 text-white border-2 border-gray-500 hover:bg-gray-500"
    }`}
  >
    Retail Sale
  </button>
</div>


              <p className="text-sm font-bold mb-2">Payment Mode</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {paymentModes.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPaymentMode(p.name)}
                    className={`cursor-pointer px-3 py-1 rounded border text-sm transition ${selectedPaymentMode === p.name ? themeClasses.paymentActive : themeClasses.paymentInactive}`}
                  >
                    {p.name}
                  </div>
                ))}
              </div>

              <input
                type="number"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                placeholder="Discount %"
                className={`w-full p-2 mb-2 rounded ${themeClasses.inputBg}`}
              />

              <p className="text-sm mb-2 font-bold">
                Subtotal: ₹{subTotal.toFixed(2)}
              </p>
              <p className="text-sm mb-2 font-bold">
                Discount: ₹{discountAmt.toFixed(2)}
              </p>
              
              <div className="space-y-2 mb-3">
  <input
    type="text"
    placeholder="Customer Name"
    value={customerName}
    onChange={(e) => setCustomerName(e.target.value)}
    className={`w-full p-2 rounded text-sm ${themeClasses.inputBg}`}
  />
  <input
    type="text"
    placeholder="Mobile Number"
    value={customerMobile}
    onChange={(e) => setCustomerMobile(e.target.value)}
    className={`w-full p-2 rounded text-sm ${themeClasses.inputBg}`}
  />
</div>
<div className="flex items-center gap-2 mb-3">
  <input
    type="checkbox"
    id="whatsappToggle"
    checked={whatsappSms}
    onChange={(e) => setWhatsappSms(e.target.checked)}
    className="w-4 h-4 cursor-pointer"
  />
  <label htmlFor="whatsappToggle" className={`text-sm font-bold ${themeClasses.itemText}`}>
    Send WhatsApp Bill?
  </label>
</div>
              <button
                onClick={finalize}
                className={`w-full p-3 rounded font-bold ${themeClasses.buttonBg} mt-3`}
              >
                Finalize & Pay ₹{finalAmount.toFixed(2)}
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Orders;
