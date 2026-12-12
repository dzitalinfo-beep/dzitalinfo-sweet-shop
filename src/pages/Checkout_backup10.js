import Layout from "../components/Layout";
import { API_BASE } from "../api/config";
import { useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { username, branch } = useAuth();
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(
    location.state?.tableName
      ? { table_name: location.state.tableName }
      : null
  );

  // ✅ FIX: Normalize incoming kotItems from Orders (name/price/qty) to Checkout format (item_name/item_price/item_qty)
  const normalizeKotItems = (items) => {
    if (!Array.isArray(items)) return [];
    return items.map((i) => ({
      // If already normalized (from DB fetch), keep as-is; else map from Orders format
      item_name: i.item_name || i.name || "",
      item_qty: i.item_qty !== undefined ? i.item_qty : (i.qty || 0),
      item_price: i.item_price !== undefined ? i.item_price : (i.price || 0),
      item_taxable_price: i.item_taxable_price !== undefined ? i.item_taxable_price : (i.item_price || i.price || 0),
      total_amount: i.total_amount !== undefined
        ? i.total_amount
        : (Number(i.item_qty !== undefined ? i.item_qty : i.qty || 0) * Number(i.item_price !== undefined ? i.item_price : i.price || 0)),
      total_taxable_value: i.total_taxable_value || 0,
      total_tax_value: i.total_tax_value || 0,
      group_name: i.group_name || "",
      item_uom: i.item_uom || "PCS",
      item_grams: i.item_grams || 0,
    }));
  };

  const [kotItems, setKotItems] = useState(
    normalizeKotItems(location.state?.kotItems || [])
  );
  const [loadingKot, setLoadingKot] = useState(false);
  const [branchDetails, setBranchDetails] = useState(null);
  const [companyDetails, setCompanyDetails] = useState(null);
  const [paymentModes, setPaymentModes] = useState([]);
  const [selectedPaymentMode, setSelectedPaymentMode] = useState(
    location.state?.selectedPaymentMode || "Cash"
  );

  const [orderRef, setOrderRef] = useState(null);
  const [daySrNo, setDaySrNo] = useState("—");
  const [isParcel, setIsParcel] = useState(location.state?.isParcel || 0);

  const [sendWhatsapp, setSendWhatsapp] = useState(
    location.state?.sendWhatsapp || false
  );

  const [printText, setPrintText] = useState("");
  // ✅ PRINT PREVIEW MODAL STATE
  const [showPreview, setShowPreview] = useState(false);

  const [billing, setBilling] = useState({
    name: location.state?.customerName || "",
    mobile: location.state?.customerMobile || "",
    gstin: "",
    address: "",
    discount: location.state?.discountPercent || 0,
    couponCode: "",
    couponDiscount: 0,
    additionalCharge: 0,
    paymentMode: location.state?.selectedPaymentMode || "Cash",
    cash: 0,
    online_cash: 0,
    bill_reference: "",
  });

  const [modalMessage, setModalMessage] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [couponApplied, setCouponApplied] = useState(false);
  const [processing, setProcessing] = useState(false);

  // ✅ AUTO-OPEN PREVIEW ON MOUNT IF COMING FROM ORDERS
  useEffect(() => {
    if (
      location.state?.autoPrint &&
      selectedTable &&
      kotItems.length > 0 &&
      !loadingKot
    ) {
      const timer = setTimeout(() => {
        handlePrintBill(false);
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [selectedTable, kotItems, loadingKot]);

  useEffect(() => {
    fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get&table=branches&condition=get_branch_det&branch=${branch}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setBranchDetails(data[0]);
      })
      .catch((err) => console.error("Error fetching branch details:", err));
  }, [branch]);

  useEffect(() => {
    if (location.state?.tableName) {
      // Table already provided from Orders
      if (location.state?.kotItems && location.state.kotItems.length > 0) {
        // ✅ FIX: Normalize items from Orders before setting
        setKotItems(normalizeKotItems(location.state.kotItems));
        setLoadingKot(false);
      } else {
        // Fetch KOT if not provided
        fetchKotDetails(location.state.tableName);
      }
    } else if (tables.length > 0 && !selectedTable) {
      const defaultTable = tables.find((t) => t.table_name === "TAKE OVER");

      if (defaultTable) {
        setSelectedTable(defaultTable);
        fetchKotDetails(defaultTable.table_name);
      }
    }
  }, [tables]);

  useEffect(() => {
    fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=get_active_table&transac=get_table_kot&condition=branch&branch=${branch}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (data?.status === "success") setTables(data.data || []);
      })
      .catch((err) => console.error("Error fetching tables:", err));
  }, [branch]);

  useEffect(() => {
    fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get&table=company`
    )
      .then((res) => res.json())
      .then((data) => {
        if (data?.status === "ok" && data.data?.length > 0) {
          setCompanyDetails(data.data[0]);
        }
      })
      .catch((err) => console.error("Error fetching company details:", err));
  }, []);

  useEffect(() => {
    fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get&table=payment_modes&condition=status`
    )
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setPaymentModes(data);
        } else {
          console.error("Unexpected response format:", data);
        }
      })
      .catch((err) => console.error("Error fetching payment modes:", err));
  }, []);

  const fetchKotDetails = async (tableName) => {
    setLoadingKot(true);
    try {
      const res = await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=get_kot_details_by_table&transac=get_table_kot&table_name_url=${encodeURIComponent(
          tableName
        )}&condition=branch&branch=${branch}`
      );
      const data = await res.json();
      
      // ✅ SAFE CHECK: Only process if data is valid
      if (data?.status === "success" && Array.isArray(data.data) && data.data.length > 0) {
        setKotItems(data.data);
        setOrderRef(data.data[0]?.order_ref || null);
        setSelectedPaymentMode(data.data[0]?.payment_mode || "Cash");
        
        const fetchedInvoiceDiscPer = Number(data.data[0]?.invoice_disc_per || 0);
        setBilling({ ...billing, discount: fetchedInvoiceDiscPer });

        // Fetch day serial number
        if (data.data[0]?.order_ref) {
          const srRes = await fetch(
            `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get&table=get_kot_by_order_ref&order_ref=${data.data[0].order_ref}`
          );
          const srData = await srRes.json();
          setDaySrNo(srData?.[0]?.day_srno || "—");
        }
      } else {
        setKotItems([]);
        setOrderRef(null);
        setDaySrNo("—");
      }
    } catch (err) {
      console.error("Error fetching KOT:", err);
      setKotItems([]);
      setOrderRef(null);
      setDaySrNo("—");
    }
    setLoadingKot(false);
  };

  const handleSelectTable = (table) => {
    setSelectedTable(table);
    fetchKotDetails(table.table_name);
  };

  const handleChange = (e) =>
    setBilling({ ...billing, [e.target.name]: e.target.value });

  const handleApplyCoupon = () => {
    if (billing.couponCode.toLowerCase() === "welcome100") {
      setBilling({ ...billing, couponDiscount: 100 });
      setModalMessage("🎉 Coupon applied: ₹100 off");
      setCouponApplied(true);
    } else {
      setBilling({ ...billing, couponDiscount: 0 });
      setModalMessage("❌ Invalid coupon");
      setCouponApplied(false);
    }
    setModalVisible(true);
  };

  useEffect(() => {
    if (modalVisible) {
      const timer = setTimeout(() => setModalVisible(false), 2500);
      return () => clearTimeout(timer);
    }
  }, [modalVisible]);

  const gstEnabled = branchDetails?.gst_bill === "Yes";
  const itemPriceField = gstEnabled ? "item_taxable_price" : "item_price";

  // ✅ SAFE CALCULATIONS: Handle empty or null data
  const subtotal = Array.isArray(kotItems)
    ? kotItems.reduce((sum, i) => sum + Number(i?.total_amount || i?.item_qty * i?.[itemPriceField] || 0), 0)
    : 0;
    
  const taxable_value = gstEnabled && Array.isArray(kotItems)
    ? kotItems.reduce((sum, i) => sum + Number(i?.total_taxable_value || 0), 0)
    : 0;
    
  const tax_value = gstEnabled && Array.isArray(kotItems)
    ? kotItems.reduce((sum, i) => sum + Number(i?.total_tax_value || 0), 0)
    : 0;

  const discountAmount = (subtotal * billing.discount) / 100;
  const additionalChargeAmount =
    (subtotal * billing.additionalCharge) / 100;
  const grandTotalRaw =
    subtotal -
    discountAmount -
    billing.couponDiscount +
    additionalChargeAmount;
  const roundOff = Math.round(grandTotalRaw) - grandTotalRaw;
  const grandTotal = Math.round(grandTotalRaw);

  const totalItems = Array.isArray(kotItems)
    ? kotItems.reduce((sum, i) => sum + Number(i?.item_qty || 0), 0)
    : 0;
    
  const formatMoney = (value) => Number(value).toFixed(2);

  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  const ms = String(now.getMilliseconds()).padStart(3, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  const transaction_number = `${yyyy}${mm}${dd}${hh}${min}${ss}${ms}${rand}`;

  const submitBilling = async () => {
    if (!selectedTable) return;

    const payload = {
      transaction_number: transaction_number,
      table_id: selectedTable?.table_id,
      table_name: selectedTable?.table_name,
      customer_name: billing.name,
      customer_mobile: billing.mobile,
      customer_gstin: billing.gstin,
      customer_address: billing.address,
      bill_reference: billing.bill_reference,
      discount: Number(billing.discount).toFixed(2),
      coupon_code: billing.couponCode,
      coupon_discount: Number(billing.couponDiscount).toFixed(2),
      additional_charge: Number(billing.additionalCharge).toFixed(2),
      additional_charge_amount: Number(additionalChargeAmount).toFixed(2),
      payment_mode: selectedPaymentMode,
      cash: Number(billing.cash).toFixed(2),
      online_cash: Number(billing.online_cash).toFixed(2),
      round_off: Number(roundOff).toFixed(2),
      subtotal: formatMoney(subtotal),
      discount_amount: formatMoney(discountAmount),
      grand_total: formatMoney(grandTotal),
      total_items: totalItems,
      gst_bill: gstEnabled ? "Yes" : "No",
      date: new Date().toISOString(),
      is_parcel: isParcel,
      kot_items: Array.isArray(kotItems) ? kotItems.map((item) => ({
        item_name: item?.item_name || "",
        item_qty: item?.item_qty || 0,
        group_name: item?.group_name || "",
        item_price: Number(item?.[itemPriceField] || 0).toFixed(2),
        total: (Number(item?.item_qty || 0) * Number(item?.[itemPriceField] || 0)).toFixed(2),
        item_uom: item?.item_uom || "PCS",
        item_grams: item?.item_grams || 0,
      })) : [],
    };

    try {
      const res = await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=billing_submit&username=${username}&branch=${branch}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();

      // ✅ WhatsApp API Trigger
      if (sendWhatsapp && billing.mobile) {
        const whatsappUrl = `https://dzitalinfo.com/whatsapp-sms-api/send-sms?customer_mobile=${billing.mobile}&customer_name=${encodeURIComponent(
          billing.name
        )}&transaction_number=${transaction_number}&msg_from=dzitalinfo-sweet-shop&to_sms=bill-invoice`;

        fetch(whatsappUrl, { mode: "no-cors" })
          .then(() => console.log("WhatsApp request sent"))
          .catch((err) => console.error("WhatsApp trigger failed", err));
      }

      console.log("Billing submitted:", data);
    } catch (err) {
      console.error("Error submitting billing:", err);
    }
  };

  // ✅ GENERATE PRINT TEXT AND SHOW PREVIEW MODAL
  const handlePrintBill = async (prePrint = false) => {
    if (processing) return;

    const totalWidth = 42;
    const line = "-".repeat(totalWidth) + "\n";

    const formatRow = (left, right) => {
      const spaceCount = totalWidth - left.length - right.length;
      return left + " ".repeat(Math.max(1, spaceCount)) + right + "\n";
    };

    const centerText = (text) => {
      if (!text) return "";
      const space = Math.floor((totalWidth - text.length) / 2);
      return " ".repeat(Math.max(0, space)) + text + "\n";
    };

    let receipt = "";
    receipt += centerText(
      `--- ${prePrint ? "PRE-BILL" : "FINAL BILL"} ---`
    );
    receipt += centerText(branchDetails?.name || "MEESALA RAJUS HOTEL");
    receipt += centerText(branchDetails?.address || "");
    if (branchDetails?.gstin_number)
      receipt += centerText(`GSTIN: ${branchDetails.gstin_number}`);
    receipt += line;
    receipt += `Table: ${selectedTable?.table_name}\n`;
    receipt += `Token: ${daySrNo}\n`;
    receipt += `Date : ${new Date().toLocaleDateString()}, ${new Date().toLocaleTimeString()}\n`;
    if (!prePrint) receipt += `Order: ${transaction_number}\n`;
    receipt += line;

    receipt += "Item                        Qty    Total\n";

    // ✅ FIX: Use normalized field names (item_name, item_qty, item_price) for all items
    if (Array.isArray(kotItems) && kotItems.length > 0) {
      kotItems.forEach((i) => {
        const itemName = (i?.item_name || "").substring(0, 25).padEnd(27);
        const itemQty = Number(i?.item_qty || 0);
        const itemPrice = Number(i?.[itemPriceField] || i?.item_price || 0);
        const itemTotal = (itemQty * itemPrice).toFixed(2).padStart(11);
        const qtyStr = String(itemQty).padStart(4);
        receipt += `${itemName}${qtyStr}${itemTotal}\n`;
      });
    } else {
      receipt += "No items found\n";
    }

    receipt += line;
    receipt += formatRow("Subtotal:", "Rs." + subtotal.toFixed(2));
    if (discountAmount > 0)
      receipt += formatRow("Discount:", "-Rs." + discountAmount.toFixed(2));
    if (billing.couponDiscount > 0)
      receipt += formatRow(
        "Coupon:",
        "-Rs." + Number(billing.couponDiscount).toFixed(2)
      );

    if (gstEnabled) {
      const cgst = tax_value / 2;
      const sgst = tax_value / 2;
      receipt += formatRow("CGST (2.5%):", "Rs." + cgst.toFixed(2));
      receipt += formatRow("SGST (2.5%):", "Rs." + sgst.toFixed(2));
    }

    receipt += formatRow("Round Off:", "Rs." + roundOff.toFixed(2));
    receipt += line;
    receipt += formatRow("GRAND TOTAL:", "Rs." + grandTotal.toFixed(2));
    receipt += line;
    receipt += `Mode: ${selectedPaymentMode}\n`;
    receipt += centerText("Thank you! Visit Again.");
    receipt += "\n\n\n\n";

    // ✅ SET PRINT TEXT AND SHOW PREVIEW MODAL
    setPrintText(receipt);
    setShowPreview(true);
  };

  // ✅ EXECUTE PRINT WHEN USER CONFIRMS
  const executePrint = async (prePrint) => {
    setProcessing(true);
    setShowPreview(false); // Close preview

    try {
      if (!prePrint) {
        await submitBilling();
      }

      const base64Data = btoa(unescape(encodeURIComponent(printText)));
      window.location.href = "rawbt:base64," + base64Data;

      setTimeout(() => {
        setProcessing(false);
        if (!prePrint) navigate("/orders");
      }, 2000);
    } catch (error) {
      console.error("Print Error:", error);
      setProcessing(false);
    }
  };

  const resetAll = () => {
    setSelectedTable(null);
    setKotItems([]);
    setBilling({
      name: "",
      mobile: "",
      gstin: "",
      address: "",
      discount: 0,
      couponCode: "",
      couponDiscount: 0,
      additionalCharge: 0,
      paymentMode: "Cash",
      cash: 0,
      online_cash: 0,
      bill_reference: "",
    });
    setCouponApplied(false);
  };

  return (
    <Layout>
      <div className="min-h-screen bg-black text-white p-6">
        <div className="max-w-6xl mx-auto bg-black/80 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-blue-700">
          {!selectedTable ? (
            <>
              <h2 className="text-xl font-semibold text-blue-300 mb-4">
                Select a Table
              </h2>
              <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                {Array.isArray(tables) && tables.map((t) => (
                  <button
                    key={t.table_id}
                    onClick={() => handleSelectTable(t)}
                    className="bg-gradient-to-br from-blue-950 to-black hover:from-blue-900 hover:to-black text-white p-4 rounded-lg border border-blue-600 shadow"
                  >
                    <div className="text-sm font-bold">{t.table_name}</div>
                    <div
                      className={`mt-1 text-xs ${
                        t.table_booked_status === "0"
                          ? "text-green-400"
                          : "text-red-400"
                      }`}
                    >
                      Occupied
                    </div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Customer Info */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold text-blue-300">
                    Checkout - {selectedTable?.table_name}
                  </h2>
                  {isParcel === 1 && (
                    <p className="text-sm font-bold text-orange-500">PARCEL</p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    name="name"
                    value={billing.name}
                    onChange={handleChange}
                    placeholder="Customer Name"
                    className="w-full bg-blue-950 text-white border border-blue-600 p-2 rounded text-sm"
                  />
                  <input
                    type="text"
                    name="mobile"
                    value={billing.mobile}
                    onChange={handleChange}
                    placeholder="Mobile Number"
                    className="w-full bg-blue-950 text-white border border-blue-600 p-2 rounded text-sm"
                  />
                  <input
                    type="text"
                    name="gstin"
                    value={billing.gstin}
                    onChange={handleChange}
                    placeholder="GSTIN"
                    className="w-full bg-blue-950 text-white border border-blue-600 p-2 rounded text-sm"
                  />
                  <input
                    type="number"
                    name="discount"
                    value={billing.discount || ""}
                    onChange={handleChange}
                    placeholder="Discount %"
                    className="w-full bg-blue-950 text-white border border-blue-600 p-2 rounded text-sm"
                  />

                  <div className="col-span-2 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      name="couponCode"
                      value={billing.couponCode}
                      onChange={handleChange}
                      placeholder="Enter Coupon Code"
                      readOnly={couponApplied}
                      className={`flex-1 bg-blue-950 text-white border border-blue-600 p-2 rounded text-sm ${
                        couponApplied ? "opacity-60 cursor-not-allowed" : ""
                      }`}
                    />
                    <button
                      onClick={handleApplyCoupon}
                      disabled={couponApplied}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm"
                    >
                      Apply
                    </button>
                  </div>

                  <input
                    type="number"
                    name="additionalCharge"
                    value={billing.additionalCharge || ""}
                    onChange={handleChange}
                    placeholder="Additional Charge %"
                    className="w-full bg-blue-950 text-white border border-blue-600 p-2 rounded text-sm mt-2"
                  />
                  <select
                    name="paymentMode"
                    value={selectedPaymentMode}
                    onChange={(e) => setSelectedPaymentMode(e.target.value)}
                    className="w-full bg-blue-950 text-white border border-blue-600 p-2 rounded text-sm mt-2"
                  >
                    {paymentModes.length > 0 ? (
                      paymentModes.map((mode) => (
                        <option key={mode.id} value={mode.name}>
                          {mode.name}
                        </option>
                      ))
                    ) : (
                      <option>Loading...</option>
                    )}
                  </select>

                  <input
                    type="number"
                    name="cash"
                    value={billing.cash || ""}
                    onChange={handleChange}
                    placeholder="Cash Paid"
                    className="w-full bg-blue-950 text-white border border-blue-600 p-2 rounded text-sm"
                  />

                  {selectedPaymentMode !== "Cash" && (
                    <>
                      <input
                        type="number"
                        name="online_cash"
                        value={billing.online_cash || ""}
                        onChange={handleChange}
                        placeholder="Online Paid"
                        className="w-full bg-blue-950 text-white border border-blue-600 p-2 rounded text-sm"
                      />
                      <input
                        type="text"
                        name="bill_reference"
                        value={billing.bill_reference || ""}
                        onChange={handleChange}
                        placeholder="Bill Reference"
                        className="w-full bg-blue-950 text-white border border-blue-600 p-2 rounded text-sm"
                      />
                    </>
                  )}
                </div>
              </div>

              {/* Order Summary */}
              <div>
                <h2 className="text-xl font-semibold text-blue-300 mb-3">
                  Order Summary
                </h2>
                {loadingKot ? (
                  <p className="text-gray-400">Loading items...</p>
                ) : !Array.isArray(kotItems) || kotItems.length === 0 ? (
                  <p className="text-gray-400">
                    No items found for this table.
                  </p>
                ) : (
                  <>
                    <div className="absolute top-0 right-0 bg-blue-600 text-white px-3 py-1 rounded-full shadow-lg z-10 text-sm">
                      Total Items: {totalItems}
                    </div>
                    <div className="max-h-64 overflow-y-auto border border-blue-600 rounded">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-blue-800/60 sticky top-0">
                          <tr>
                            <th className="p-2">Item</th>
                            <th className="p-2 text-center">Qty</th>
                            <th className="p-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {kotItems.map((item, idx) => (
                            <tr
                              key={idx}
                              className="border-t border-blue-700 bg-blue-800/40"
                            >
                              <td className="p-2">{item?.item_name || ""}</td>
                              <td className="p-2 text-center">
                                {item?.item_qty || 0}
                              </td>
                              <td className="p-2 text-right">
                                ₹
                                {formatMoney(
                                  (item?.item_qty || 0) * (item?.[itemPriceField] || 0)
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-4 text-sm bg-blue-950/50 p-3 rounded-lg border border-blue-700 text-right">
                      {gstEnabled && (
                        <>
                          <p>Taxable: ₹{formatMoney(taxable_value)}</p>
                          <p>Tax (CGST+SGST): ₹{formatMoney(tax_value)}</p>
                        </>
                      )}
                      <p>Subtotal: ₹{formatMoney(subtotal)}</p>
                      <p>Discount: -₹{formatMoney(discountAmount)}</p>
                      <p>Coupon: -₹{formatMoney(billing.couponDiscount)}</p>
                      <p>
                        Additional Charge: +₹
                        {formatMoney(additionalChargeAmount)}
                      </p>
                      <p>Round Off: ₹{formatMoney(roundOff)}</p>
                      <p className="text-lg font-bold text-green-400 mt-2">
                        Grand Total: ₹{formatMoney(grandTotal)}
                      </p>
                    </div>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <button
                        onClick={() => handlePrintBill(false)}
                        disabled={processing}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded"
                      >
                        {processing ? "Processing..." : "Finalize & Print Bill"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {modalVisible && (
        <div className="fixed bottom-6 right-6 bg-gray-800 text-white px-4 py-2 rounded shadow-lg animate-fade-in">
          {modalMessage}
        </div>
      )}

      {/* ✅ PRINT PREVIEW MODAL */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="bg-white text-black w-full max-w-sm rounded-lg shadow-2xl overflow-hidden">
            <div className="bg-blue-700 text-white p-3 font-bold flex justify-between">
              <span>Print Preview</span>
              <button onClick={() => setShowPreview(false)}>✕</button>
            </div>

            {/* The actual receipt preview */}
            <div className="p-4 bg-gray-100">
              <pre className="text-[12px] leading-tight font-mono whitespace-pre-wrap border border-dashed border-gray-400 p-2 bg-white">
                {printText}
              </pre>
            </div>

            <div className="p-3 flex gap-2">
              <button
                onClick={() => setShowPreview(false)}
                className="flex-1 px-4 py-2 bg-gray-300 rounded font-bold"
              >
                Cancel
              </button>
              <button
                onClick={() => executePrint(false)}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded font-bold shadow-lg active:scale-95 transition-transform"
              >
                Confirm & Print
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

export default Checkout;


