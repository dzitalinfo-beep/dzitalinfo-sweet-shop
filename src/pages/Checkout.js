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

  // ✅ Normalize incoming kotItems
  const normalizeKotItems = (items) => {
    if (!Array.isArray(items)) return [];
    return items.map((i) => ({
      item_name: i.item_name || i.name || "",
      item_qty: i.item_qty !== undefined ? i.item_qty : (i.qty || 0),
      item_price: i.item_price !== undefined ? i.item_price : (i.price || 0),
      total_amount: i.total_amount !== undefined
        ? i.total_amount
        : (Number(i.item_qty !== undefined ? i.item_qty : i.qty || 0) * Number(i.item_price !== undefined ? i.item_price : i.price || 0)),
      total_taxable_value: i.total_taxable_value || 0,
      total_tax_value: i.total_tax_value || 0,
      group_name: i.group_name || "",
      item_uom: i.item_uom || "PCS",
      item_grams: i.item_grams || 0,
      item_tax: i.item_tax || 0,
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
  cash: location.state?.cash ?? 0,
  online_cash: location.state?.online_cash ?? 0,
  online_mode: location.state?.online_mode || "",
  payment_mode_type: location.state?.payment_mode_type || "cash",
  paid_amount: location.state?.paid_amount ?? 0,
  bill_reference: "",
});

   
  const [modalMessage, setModalMessage] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [couponApplied, setCouponApplied] = useState(false);
  const [processing, setProcessing] = useState(false);

  // ✅ AUTO-OPEN PREVIEW ON MOUNT
  useEffect(() => {
    if (
      location.state?.autoPrint &&
      selectedTable &&
      kotItems.length > 0 &&
      !loadingKot &&
      (branchDetails || companyDetails)
    ) {
      const timer = setTimeout(() => {
        handlePrintBill(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [selectedTable, kotItems, loadingKot, branchDetails, companyDetails]);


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

  // ✅ FETCH COMPANY DETAILS DYNAMICALLY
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
    if (location.state?.tableName) {
      if (location.state?.kotItems && location.state.kotItems.length > 0) {
        setKotItems(normalizeKotItems(location.state.kotItems));
        setLoadingKot(false);
      } else {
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
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get&table=payment_modes&condition=status`
    )
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setPaymentModes(data);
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

      if (data?.status === "success" && Array.isArray(data.data) && data.data.length > 0) {
        setKotItems(data.data);
        setOrderRef(data.data[0]?.order_ref || null);
        setSelectedPaymentMode(data.data[0]?.payment_mode || "Cash");

        const fetchedInvoiceDiscPer = Number(data.data[0]?.invoice_disc_per || 0);
        setBilling({ ...billing, discount: fetchedInvoiceDiscPer });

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

  // ✅ Subtotal: use total_amount if available, else qty * price
  const subtotal = Array.isArray(kotItems)
    ? kotItems.reduce((sum, i) => {
        const total = Number(i?.total_amount || 0);
        if (total > 0) return sum + total;
        return sum + Number(i?.item_qty || 0) * Number(i?.[itemPriceField] || i?.item_price || 0);
      }, 0)
    : 0;

  const taxable_value = gstEnabled && Array.isArray(kotItems)
    ? kotItems.reduce((sum, i) => sum + Number(i?.total_taxable_value || 0), 0)
    : 0;

  const tax_value = gstEnabled && Array.isArray(kotItems)
    ? kotItems.reduce((sum, i) => sum + Number(i?.total_tax_value || 0), 0)
    : 0;

  const discountAmount = (subtotal * billing.discount) / 100;
  const additionalChargeAmount = (subtotal * billing.additionalCharge) / 100;
  const grandTotalRaw =
    subtotal - discountAmount - billing.couponDiscount + additionalChargeAmount;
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

    let invoice_taxable = 0;
    let invoice_tax_amt = 0;
    let invoice_cgst_amt = 0;
    let invoice_sgst_amt = 0;

    if (Array.isArray(kotItems)) {
      kotItems.forEach((item) => {
        const qty = Number(item?.item_qty || 0);
        const price = Number(item?.item_price || 0);
        const tax = Number(item?.item_tax || 0);
        // Use total_amount if available for GRAM items (price already includes full total)
        const total = Number(item?.total_amount || 0) > 0
          ? Number(item.total_amount)
          : qty * price;
        const taxableValue = total / (1 + tax / 100);
        const taxValue = total - taxableValue;
        const cgst = taxValue / 2;
        const sgst = taxValue / 2;
        invoice_taxable += taxableValue;
        invoice_tax_amt += taxValue;
        invoice_cgst_amt += cgst;
        invoice_sgst_amt += sgst;
      });
    }

  const cashPaid   = Number(billing.cash  || location.state?.cash  || 0);
const onlinePaid = Number(billing.online_cash || location.state?.online_cash || 0);
const paidAmt    = cashPaid + onlinePaid > 0
  ? cashPaid + onlinePaid
  : Number(billing.paid_amount || location.state?.paid_amount || grandTotal);

const payload = {
  transaction_number:        transaction_number,
  table_id:                  selectedTable?.table_id,
  table_name:                selectedTable?.table_name,
  customer_name:             billing.name,
  customer_mobile:           billing.mobile,
  customer_gstin:            billing.gstin,
  customer_address:          billing.address,
  bill_reference:            billing.bill_reference,
  discount:                  Number(billing.discount).toFixed(2),
  coupon_code:               billing.couponCode,
  coupon_discount:           Number(billing.couponDiscount).toFixed(2),
  additional_charge:         Number(billing.additionalCharge).toFixed(2),
  additional_charge_amount:  Number(additionalChargeAmount).toFixed(2),
  payment_mode:              selectedPaymentMode,
  payment_mode_type:         billing.payment_mode_type || location.state?.payment_mode_type || "cash",
  online_mode:               billing.online_mode || location.state?.online_mode || "",
  cash:                      cashPaid.toFixed(2),
  online_cash:               onlinePaid.toFixed(2),
  paid_amount:               paidAmt.toFixed(2),
  round_off:                 Number(roundOff).toFixed(2),
  subtotal:                  formatMoney(subtotal),
  invoice_taxable:           formatMoney(invoice_taxable),
  invoice_tax_amt:           formatMoney(invoice_tax_amt),
  invoice_cgst_amt:          formatMoney(invoice_cgst_amt),
  invoice_sgst_amt:          formatMoney(invoice_sgst_amt),
  discount_amount:           formatMoney(discountAmount),
  grand_total:               formatMoney(grandTotal),
  total_items:               totalItems,
  gst_bill:                  gstEnabled ? "Yes" : "No",
  date:                      new Date().toISOString(),
  is_parcel:                 isParcel,
  kot_items:                 Array.isArray(kotItems)
    ? kotItems.map((item) => {
        const qty   = Number(item?.item_qty || 0);
        const price = Number(item?.item_price || 0);
        const tax   = Number(item?.item_tax || 0);
        const total = Number(item?.total_amount || 0) > 0 ? Number(item.total_amount) : qty * price;
        const taxableValue = total / (1 + tax / 100);
        const taxValue     = total - taxableValue;
        const cgst         = taxValue / 2;
        const sgst         = taxValue / 2;
        return {
          item_name:      item?.item_name || "",
          item_qty:       qty,
          group_name:     item?.group_name || "",
          item_price:     price.toFixed(2),
          total:          total.toFixed(2),
          item_uom:       item?.item_uom || "PCS",
          item_grams:     item?.item_grams || 0,
          item_tax:       tax,
          tax_value:      taxValue.toFixed(2),
          cgst_value:     cgst.toFixed(2),
          sgst_value:     sgst.toFixed(2),
          taxable_value:  taxableValue.toFixed(2),
        };
      })
    : [],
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

  // ✅ GENERATE PRINT TEXT — item_name already contains full display string from Orders
  const handlePrintBill = async (prePrint = false) => {
    if (processing) return;

    const totalWidth = 42;
    const line = "-".repeat(totalWidth) + "\n";
    const dblLine = "=".repeat(totalWidth) + "\n";

    const formatRow = (left, right) => {
      const spaceCount = totalWidth - left.length - right.length;
      return left + " ".repeat(Math.max(1, spaceCount)) + right + "\n";
    };

    const centerText = (text) => {
      if (!text) return "";
      const trimmed = String(text).substring(0, totalWidth);
      const space = Math.floor((totalWidth - trimmed.length) / 2);
      return " ".repeat(Math.max(0, space)) + trimmed + "\n";
    };

    // ✅ Dynamic company/branch details
    const shopName =
      branchDetails?.name ||
      companyDetails?.company_name ||
      "SHOP";
    const shopAddress =
      branchDetails?.address ||
      companyDetails?.address ||
      "";
    const shopGstin =
      branchDetails?.gstin_number ||
      companyDetails?.gstin_number ||
      "";
    const shopMobile =
      branchDetails?.mobile ||
      companyDetails?.proprietor_mobile ||
      "";
    const termsText = companyDetails?.terms_and_conditions || "";

    let receipt = "";

    // ── HEADER ──
    receipt += dblLine;
    receipt += centerText(shopName);
    if (shopAddress) receipt += centerText(shopAddress);
    if (shopMobile) receipt += centerText("Ph: " + shopMobile);
    if (shopGstin) receipt += centerText("GSTIN: " + shopGstin);
    receipt += dblLine;

    receipt += centerText(`*** ${prePrint ? "PRE-BILL" : "INVOICE"} ***`);
    receipt += line;

    receipt += `Table   : ${selectedTable?.table_name || ""}\n`;
    receipt += `Date    : ${new Date().toLocaleDateString()}\n`;
    receipt += `Time    : ${new Date().toLocaleTimeString()}\n`;
    if (!prePrint) receipt += `Ref No  : ${transaction_number}\n`;
    if (billing.name) receipt += `Customer: ${billing.name}\n`;
    if (billing.mobile) receipt += `Mobile  : ${billing.mobile}\n`;
    receipt += line;

    // ── ITEMS — show same display name as KOT panel ──
receipt +=
  "Item".padEnd(14) +
  "Price".padStart(8) +
  "Qty".padStart(6) +
  "Amt".padStart(10) +
  "\n";



receipt += line;


    let invoiceTaxable = 0;
    let invoiceCgst = 0;
    let invoiceSgst = 0;
    let hasAnyTax = false;

    if (Array.isArray(kotItems) && kotItems.length > 0) {
      kotItems.forEach((i) => {

        const itemQty = Number(i?.item_qty || 0);

const itemPrice = Number(i?.item_price || 0);

const lineTotal =
  Number(i?.total_amount || 0) > 0
    ? Number(i.total_amount)
    : itemQty * itemPrice;

        // item_name already has the full display string e.g.
        // "gulla3 - ₹30.00 × 4 = ₹120.00" or "gulla3 - ₹300.00 (1kg)"
const itemName = i?.item_name || "";

const itemTotal =
  Number(i?.total_amount || 0) > 0
    ? Number(i.total_amount)
    : itemQty * itemPrice;

receipt +=
  itemName.substring(0, 14).padEnd(14) +
  itemPrice.toFixed(2).padStart(8) +
  itemQty.toString().padStart(6) +
  itemTotal.toFixed(2).padStart(10) +
  "\n";

        // Per-item tax calculation
        const tax = Number(i?.item_tax || 0);
        if (tax > 0) hasAnyTax = true;
        const taxable = lineTotal / (1 + tax / 100);
        const taxVal = lineTotal - taxable;
        invoiceTaxable += taxable;
        invoiceCgst += taxVal / 2;
        invoiceSgst += taxVal / 2;
      });
    } else {
      receipt += "No items found\n";
    }

    receipt += line;

    // ── TOTALS ──
    receipt += formatRow("Subtotal:", "Rs." + subtotal.toFixed(2));

    if (discountAmount > 0)
      receipt += formatRow("Discount (" + billing.discount + "%):", "-Rs." + discountAmount.toFixed(2));

    if (Number(billing.couponDiscount) > 0)
      receipt += formatRow("Coupon Disc:", "-Rs." + Number(billing.couponDiscount).toFixed(2));

    if (additionalChargeAmount > 0)
      receipt += formatRow("Add. Charge:", "+Rs." + additionalChargeAmount.toFixed(2));

    // ✅ TAX BIFURCATION
    const totalTax = invoiceCgst + invoiceSgst;
    if (hasAnyTax && totalTax > 0) {
      receipt += line;
      receipt += centerText("-- Tax Bifurcation --");
      receipt += formatRow("Taxable Amt:", "Rs." + invoiceTaxable.toFixed(2));
      receipt += formatRow("CGST:", "Rs." + invoiceCgst.toFixed(2));
      receipt += formatRow("SGST:", "Rs." + invoiceSgst.toFixed(2));
      receipt += formatRow("Total Tax:", "Rs." + totalTax.toFixed(2));
    }

    receipt += line;
    receipt += formatRow("Round Off:", "Rs." + roundOff.toFixed(2));
    receipt += dblLine;
    receipt += formatRow("GRAND TOTAL:", "Rs." + grandTotal.toFixed(2));
    receipt += dblLine;
    receipt += `Payment: ${selectedPaymentMode}\n`;
    receipt += line;

    if (termsText) {
      receipt += centerText(termsText);
      receipt += line;
    }

    receipt += centerText("** Thank you! Visit Again **");
    receipt += "\n\n\n\n";

    setPrintText(receipt);
    setShowPreview(true);
  };


  // ✅ EXECUTE PRINT — redirect to Orders after print
const executePrint = async (prePrint) => {

  if (processing) return;

  setProcessing(true);

  setShowPreview(false);

  try {

    // ✅ SAVE BILL FIRST
    if (!prePrint) {
      await submitBilling();
    }

    // ✅ CREATE PRINT WINDOW
    const printWindow = window.open("", "", "width=400,height=600");

    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice</title>

          <style>

            body{
              font-family: monospace;
              width:80mm;
              margin:0;
              padding:10px;
              font-size:12px;
            }

            pre{
              white-space:pre-wrap;
              word-wrap:break-word;
            }

            @media print{
              body{
                width:80mm;
              }
            }

          </style>
        </head>

        <body>

          <pre>${printText}</pre>

        </body>
      </html>
    `);

    printWindow.document.close();

    // ✅ WAIT & PRINT
    setTimeout(() => {

      printWindow.focus();

      printWindow.print();

      printWindow.close();

      navigate("/orders");

      setProcessing(false);

    }, 500);

  } catch (error) {

    console.error("Browser Print Error:", error);

    setProcessing(false);
  }
};


const executeRawBtPrint = async () => {

  if (processing) return;

  setProcessing(true);

  setShowPreview(false);

  try {

    // FAST RAWBT OPEN
    const base64Data = btoa(
      unescape(encodeURIComponent(printText))
    );

    window.location.href =
      `rawbt:base64,${base64Data}`;

    // SAVE IN BACKGROUND
    submitBilling();

    // FAST REDIRECT
    setTimeout(() => {

      setProcessing(false);

      navigate("/orders");

    }, 300);

  } catch (err) {

    console.error("RAWBT Print Error:", err);

    setProcessing(false);
  }
};
  // ✅ CANCEL PRINT PREVIEW → go to Orders
  const handleCancelPreview = () => {
    setShowPreview(false);
    navigate("/orders");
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
                  <p className="text-gray-400">No items found for this table.</p>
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
                          {kotItems.map((item, idx) => {
                            // ✅ Show same display as KOT panel — item_name already has full label
                            const lineTotal = Number(item?.total_amount || 0) > 0
                              ? Number(item.total_amount)
                              : Number(item?.item_qty || 0) * Number(item?.item_price || 0);
                            return (
                              <tr
                                key={idx}
                                className="border-t border-blue-700 bg-blue-800/40"
                              >
                                <td className="p-2">{item?.item_name || ""}</td>
                                <td className="p-2 text-center">{item?.item_qty || 0}</td>
                                <td className="p-2 text-right">
                                  ₹{formatMoney(lineTotal)}
                                </td>
                              </tr>
                            );
                          })}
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
                      <p>Additional Charge: +₹{formatMoney(additionalChargeAmount)}</p>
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
            {/* Header */}
            <div className="bg-blue-700 text-white p-3 font-bold flex justify-between items-center">
              <span>🧾 Bill Preview</span>
              <button
                onClick={handleCancelPreview}
                className="w-7 h-7 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center font-bold text-sm transition"
              >
                ✕
              </button>
            </div>

            {/* Receipt text */}
            <div className="p-4 bg-gray-100 max-h-[75vh] overflow-y-auto flex justify-center">
              <pre
                className="
                  text-[11px]
                  leading-tight
                  font-mono
                  whitespace-pre-wrap
                  border
                  border-dashed
                  border-gray-400
                  p-4
                  bg-white
                  text-left
                  w-full
                  max-w-[320px]
                  shadow-lg
                  rounded
                "
              >
                {printText}
              </pre>
            </div>

            {/* Action buttons */}
          <div className="flex gap-2 justify-end">

  {/* Cancel */}
  <button
    onClick={handleCancelPreview}
    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold"
  >
    Cancel
  </button>

  {/* Normal Print */}
  <button
    onClick={() => executePrint(false)}
    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-bold"
  >
    Confirm & Print
  </button>

  {/* RAWBT PRINT */}
  <button
    onClick={() => executeRawBtPrint()}
    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold"
  >
    RAWBT Print
  </button>

</div>

          </div>
        </div>
      )}
    </Layout>
  );
}

export default Checkout;