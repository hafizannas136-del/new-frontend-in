"use client";

import { useEffect, useRef, useState } from "react";

const BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/"
  "https://new-small-inventory-backend.vercel.app"

).replace(/\/+$/, "");

const PRODUCT_API = `${BASE_URL}/api/products`;
const CUSTOMER_API = `${BASE_URL}/api/customers`;
const ORDER_API = `${BASE_URL}/api/orders`;

const EMPTY_PRODUCT = {
  name: "",
  category: "",
  price: "",
  quantity: "",
};

const EMPTY_CUSTOMER = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
};

const createEmptyManualOrder = () => ({
  customerId: "",
  items: [{ productId: "", quantity: "1" }],
});

const currency = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 2,
});

const inputClass =
  "w-full rounded-xl border border-[#40516a] bg-[#101a2b] px-3 py-2.5 text-sm text-[#e2e8f0] placeholder:text-[#a0aec0] outline-none focus:border-[#d4af37] focus:ring-2 focus:ring-[#d4af37]/25";

const buttonClass =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4af37] disabled:cursor-not-allowed disabled:opacity-50";

function stockStatus(quantity) {
  if (quantity === 0) return "Out of stock";
  if (quantity <= 8) return "Low stock";
  return "In stock";
}

const statusStyles = {
  "In stock": "bg-[#123c32] text-[#9de9c8]",
  "Low stock": "bg-[#3c2d15] text-[#fcd58a]",
  "Out of stock": "bg-[#44232d] text-[#fda4af]",
};

const orderStatusStyles = {
  Pending: "bg-[#3c2d15] text-[#fcd58a]",
  Confirmed: "bg-[#173652] text-[#a5d8ff]",
  Shipped: "bg-[#3b3020] text-[#edca69]",
  Delivered: "bg-[#123c32] text-[#9de9c8]",
  Cancelled: "bg-[#44232d] text-[#fda4af]",
};

async function request(api, path = "", options = {}) {
  const response = await fetch(`${api}${path}`, {
    cache: "no-store",
    ...options,
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || `Request failed (HTTP ${response.status}).`
    );
  }

  if (data === null) {
    throw new Error("Invalid server response.");
  }

  return data;
}

function OrderSuccessDialog({ success, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="order-success-title"
      aria-describedby="order-success-description"
      onClose={onClose}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-[#24866c] bg-[#172235] p-6 text-center text-[#f8fafc] shadow-[0_25px_65px_#00000090] backdrop:bg-[#030712]/80 sm:p-8"
    >
      <div className="mx-auto grid size-20 place-items-center rounded-full border border-[#24866c] bg-[#123c32] text-5xl text-[#9de9c8]" aria-hidden="true">
        ✓
      </div>
      <h2 id="order-success-title" className="mt-5 text-2xl font-bold">
        Order Complete Successfully
      </h2>
      <p id="order-success-description" className="mt-3 text-sm text-[#bbc8d8]">
        {success.message}
      </p>
      {success.id && (
        <p className="mt-4 break-all rounded-xl border border-[#34435a] bg-[#101a2b] p-3 text-xs text-[#edca69]">
          Order ID: {success.id}
        </p>
      )}
      <button
        type="button"
        autoFocus
        onClick={() => dialogRef.current?.close()}
        className={`${buttonClass} mt-6 w-full bg-[#047857] text-white hover:bg-[#065f46]`}
      >
        Done
      </button>
    </dialog>
  );
}

export default function InventoryPage() {
  const [activeTab, setActiveTab] = useState("products");

  // PRODUCTS
  const [products, setProducts] = useState([]);
  const [productSearch, setProductSearch] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("");
  const [productLoading, setProductLoading] = useState(true);
  const [productError, setProductError] = useState("");
  const [productDialog, setProductDialog] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [productFormError, setProductFormError] = useState("");
  const [productSaving, setProductSaving] = useState(false);

  // CUSTOMERS
  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerLoading, setCustomerLoading] = useState(true);
  const [customerError, setCustomerError] = useState("");
  const [customerDialog, setCustomerDialog] = useState(null);
  const [customerForm, setCustomerForm] = useState(EMPTY_CUSTOMER);
  const [customerFormError, setCustomerFormError] = useState("");
  const [customerSaving, setCustomerSaving] = useState(false);

  // ORDERS
  const [orders, setOrders] = useState([]);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderLoading, setOrderLoading] = useState(true);
  const [orderError, setOrderError] = useState("");
  const [orderStatusUpdating, setOrderStatusUpdating] = useState(null);

  // MULTIPLE PRODUCT ORDER
  const [manualOrder, setManualOrder] = useState(
    createEmptyManualOrder()
  );
  const [manualOrderSaving, setManualOrderSaving] = useState(false);
  const [manualOrderError, setManualOrderError] = useState("");
  const [manualOrderSuccess, setManualOrderSuccess] = useState("");
  const [orderSuccess, setOrderSuccess] = useState(null);

  // LOAD DATA
  async function loadProducts() {
    setProductLoading(true);
    setProductError("");

    try {
      const data = await request(PRODUCT_API);

      if (!Array.isArray(data)) {
        throw new Error("Products API must return an array.");
      }

      setProducts(data);
    } catch (error) {
      setProductError(error.message);
    } finally {
      setProductLoading(false);
    }
  }

  async function loadCustomers() {
    setCustomerLoading(true);
    setCustomerError("");

    try {
      const data = await request(CUSTOMER_API);

      if (!Array.isArray(data)) {
        throw new Error("Customers API must return an array.");
      }

      setCustomers(data);
    } catch (error) {
      setCustomerError(error.message);
    } finally {
      setCustomerLoading(false);
    }
  }

  async function loadOrders() {
    setOrderLoading(true);
    setOrderError("");

    try {
      const data = await request(ORDER_API);

      if (!Array.isArray(data)) {
        throw new Error("Orders API must return an array.");
      }

      setOrders(data);
    } catch (error) {
      setOrderError(error.message);
    } finally {
      setOrderLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
    loadCustomers();
    loadOrders();
  }, []);

  // FILTERS
  const categories = [
    ...new Set(products.map((product) => product.category)),
  ].sort();

  const filteredProducts = products.filter((product) => {
    const term = productSearch.trim().toLowerCase();

    return (
      (!category || product.category === category) &&
      (!stock || stockStatus(product.quantity) === stock) &&
      `${product.name} ${product.category}`
        .toLowerCase()
        .includes(term)
    );
  });

  const filteredCustomers = customers.filter((customer) => {
    const term = customerSearch.trim().toLowerCase();

    return `${customer.name} ${customer.email} ${customer.phone} ${customer.city}`
      .toLowerCase()
      .includes(term);
  });

  const filteredOrders = orders.filter((order) => {
    const term = orderSearch.trim().toLowerCase();

    const searchable = [
      order.customerName,
      order.phone,
      order.email,
      order.city,
      order.address,
      order.source,
      order.status,
      order.id,
      ...(order.items || []).map((item) => item.productName),
    ]
      .join(" ")
      .toLowerCase();

    return searchable.includes(term);
  });

  // PRODUCT DIALOG
  function openProductDialog(type, product = null) {
    setProductForm(
      product
        ? {
            name: product.name,
            category: product.category,
            price: String(product.price),
            quantity: String(product.quantity),
          }
        : EMPTY_PRODUCT
    );

    setProductFormError("");
    setProductDialog({ type, product });
  }

  async function saveProduct(event) {
    event.preventDefault();

    if (productSaving) return;

    const id = productDialog.product?.id;
    const path = id ? `/${encodeURIComponent(id)}` : "";

    setProductSaving(true);
    setProductFormError("");

    try {
      if (productDialog.type === "delete") {
        await request(PRODUCT_API, path, { method: "DELETE" });

        setProducts((items) =>
          items.filter((item) => item.id !== id)
        );
      } else {
        const fields = {
          name: productForm.name.trim(),
          category: productForm.category.trim(),
          price: Number(productForm.price),
          quantity: Number(productForm.quantity),
        };

        if (!fields.name || !fields.category) {
          throw new Error("Enter a product name and category.");
        }

        if (
          !Number.isFinite(fields.price) ||
          fields.price < 0 ||
          !Number.isInteger(fields.quantity) ||
          fields.quantity < 0
        ) {
          throw new Error("Enter a valid price and whole quantity.");
        }

        const product = await request(PRODUCT_API, path, {
          method: id ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fields),
        });

        setProducts((items) =>
          id
            ? items.map((item) => item.id === id ? product : item)
            : [...items, product]
        );
      }

      setProductDialog(null);
    } catch (error) {
      setProductFormError(error.message);
    } finally {
      setProductSaving(false);
    }
  }

  // CUSTOMER DIALOG
  function openCustomerDialog(type, customer = null) {
    setCustomerForm(
      customer
        ? {
            name: customer.name || "",
            email: customer.email || "",
            phone: customer.phone || "",
            address: customer.address || "",
            city: customer.city || "",
          }
        : EMPTY_CUSTOMER
    );

    setCustomerFormError("");
    setCustomerDialog({ type, customer });
  }

  async function saveCustomer(event) {
    event.preventDefault();

    if (customerSaving) return;

    const id = customerDialog.customer?.id;
    const path = id ? `/${encodeURIComponent(id)}` : "";

    setCustomerSaving(true);
    setCustomerFormError("");

    try {
      if (customerDialog.type === "delete") {
        await request(CUSTOMER_API, path, { method: "DELETE" });

        setCustomers((items) =>
          items.filter((item) => item.id !== id)
        );
      } else {
        const fields = {
          name: customerForm.name.trim(),
          email: customerForm.email.trim(),
          phone: customerForm.phone.trim(),
          address: customerForm.address.trim(),
          city: customerForm.city.trim(),
        };

        if (!fields.name || !fields.phone) {
          throw new Error("Customer name and phone are required.");
        }

        const customer = await request(CUSTOMER_API, path, {
          method: id ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fields),
        });

        setCustomers((items) =>
          id
            ? items.map((item) => item.id === id ? customer : item)
            : [...items, customer]
        );
      }

      setCustomerDialog(null);
    } catch (error) {
      setCustomerFormError(error.message);
    } finally {
      setCustomerSaving(false);
    }
  }

  // UNLIMITED MULTIPLE PRODUCT ORDER HELPERS
  function addManualOrderItem() {
    setManualOrder((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { productId: "", quantity: "1" },
      ],
    }));

    setManualOrderError("");
    setManualOrderSuccess("");
  }

  function removeManualOrderItem(index) {
    setManualOrder((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));

    setManualOrderError("");
    setManualOrderSuccess("");
  }

  function updateManualOrderItem(index, field, value) {
    setManualOrder((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));

    setManualOrderError("");
    setManualOrderSuccess("");
  }

  const manualOrderTotal = manualOrder.items.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);

    return (
      sum +
      (product
        ? product.price * (Number(item.quantity) || 0)
        : 0)
    );
  }, 0);

  // CREATE MULTIPLE PRODUCT ORDER
  async function createManualOrder(event) {
    event.preventDefault();

    if (manualOrderSaving) return;

    setManualOrderSaving(true);
    setManualOrderError("");
    setManualOrderSuccess("");

    try {
      if (!manualOrder.customerId) {
        throw new Error("Please select a customer.");
      }

      if (!manualOrder.items.length) {
        throw new Error("Add at least one product.");
      }

      const items = manualOrder.items.map((item) => {
        const product = products.find(
          (p) => p.id === item.productId
        );

        const quantity = Number(item.quantity);

        if (!product) {
          throw new Error("Please select every product.");
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
          throw new Error(`Invalid quantity for ${product.name}.`);
        }

        return {
          product: product.id,
          quantity,
        };
      });

      // CHECK COMBINED QUANTITY FOR REPEATED PRODUCTS
      const quantities = {};

      for (const item of items) {
        quantities[item.product] =
          (quantities[item.product] || 0) + item.quantity;
      }

      for (const [productId, totalQuantity] of Object.entries(quantities)) {
        const product = products.find((p) => p.id === productId);

        if (!product || totalQuantity > product.quantity) {
          throw new Error(
            `Only ${product?.quantity ?? 0} units of ${
              product?.name || "this product"
            } are available.`
          );
        }
      }

      const result = await request(ORDER_API, "/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: manualOrder.customerId,
          items,
        }),
      });

      setManualOrder(createEmptyManualOrder());

      setManualOrderSuccess(
        `Order created successfully! Order ID: ${result.id}`
      );
      setOrderSuccess({
        id: result.id,
        message: "Your order has been created successfully.",
      });

      await Promise.all([loadOrders(), loadProducts()]);
    } catch (error) {
      setManualOrderError(error.message);
    } finally {
      setManualOrderSaving(false);
    }
  }

  // UPDATE ORDER STATUS
  async function updateOrderStatus(orderId, status) {
    if (orderStatusUpdating) return;

    setOrderStatusUpdating(orderId);
    setOrderError("");

    try {
      await request(
        ORDER_API,
        `/${encodeURIComponent(orderId)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }
      );

      if (status === "Delivered") {
        setOrderSuccess({
          id: orderId,
          message: "The order has been marked as delivered successfully.",
        });
      }

      await Promise.all([loadOrders(), loadProducts()]);
    } catch (error) {
      await loadOrders();
      setOrderError(error.message);
    } finally {
      setOrderStatusUpdating(null);
    }
  }

  // EXPORT PRODUCTS
  function exportJson() {
    const file = new Blob(
      [JSON.stringify(filteredProducts, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = "products.json";
    link.click();

    URL.revokeObjectURL(url);
  }

  // STATISTICS
  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "Delivered"
  ).length;

  const onlineOrders = orders.filter(
    (order) => order.source === "online"
  ).length;

  const manualOrders = orders.filter(
    (order) => order.source === "manual"
  ).length;

  const totalSales = orders
    .filter((order) => order.status !== "Cancelled")
    .reduce(
      (sum, order) => sum + (Number(order.totalAmount) || 0),
      0
    );

  return (
    <div className="storeflow-theme min-h-screen bg-[#0b1120] text-[#f8fafc]" style={{ colorScheme: "dark" }}>
      {/* HEADER */}
      <header className="border-b border-[#34435a] bg-[#111a2a] shadow-[0_8px_28px_#00000035]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-2.5 text-xl font-bold">
            <span className="grid size-9 place-items-center rounded-xl bg-[#d4af37] text-[#17130a] hover:bg-[#eac65a]">
              SF
            </span>
            StoreFlow
          </div>

          <nav className="flex flex-wrap gap-2">
            {["products", "customers", "orders"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`${buttonClass} ${
                  activeTab === tab
                    ? "bg-[#d4af37] text-[#17130a] hover:bg-[#eac65a]"
                    : "bg-[#25334a] text-[#bbc8d8] hover:bg-[#303847]"
                }`}
              >
                {tab === "orders"
                  ? `Orders (${orders.length})`
                  : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-8">
        {/* PRODUCTS TAB */}
        {activeTab === "products" && (
          <>
            <section className="rounded-3xl border border-[#6b5935] shadow-[0_16px_40px_#00000040] bg-gradient-to-br from-[#101b2e] via-[#1e2b40] to-[#3a3327] px-6 py-10 text-white sm:px-10">
              <h1 className="text-3xl font-bold sm:text-5xl">
                Inventory Overview
              </h1>
              <p className="mt-3 text-sm text-[#dce3ed]">
                Track products, stock levels and inventory value.
              </p>
              <button
                className={`${buttonClass} mt-6 bg-[#d4af37] text-[#17130a] hover:bg-[#eac65a]`}
                onClick={() => openProductDialog("create")}
                disabled={productLoading || Boolean(productError)}
              >
                + Add Product
              </button>
            </section>

            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                ["Products", products.length, `${categories.length} categories`],
                [
                  "Inventory Value",
                  currency.format(
                    products.reduce(
                      (sum, p) => sum + p.price * p.quantity,
                      0
                    )
                  ),
                  "Price × stock",
                ],
                [
                  "Low Stock",
                  products.filter(
                    (p) => stockStatus(p.quantity) === "Low stock"
                  ).length,
                  "1–8 units remaining",
                ],
                [
                  "Out of Stock",
                  products.filter((p) => p.quantity === 0).length,
                  "0 units remaining",
                ],
              ].map(([label, value, detail]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-[#34435a] bg-[#172235] p-4 shadow-[0_8px_24px_#00000030] sm:p-5"
                >
                  <p className="text-sm text-[#a0aec0]">{label}</p>
                  <p className="mt-2 break-words text-xl font-bold sm:text-3xl">
                    {productLoading || productError ? "—" : value}
                  </p>
                  <p className="mt-1 text-xs text-[#a0aec0]">{detail}</p>
                </div>
              ))}
            </section>

            <section className="overflow-hidden rounded-2xl border border-[#34435a] bg-[#172235] shadow-[0_8px_24px_#00000030]">
              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">Products</h2>
                    <p className="text-sm text-[#a0aec0]">
                      Manage your catalog.
                    </p>
                  </div>
                  <button
                    className={`${buttonClass} border border-[#35445a]`}
                    onClick={exportJson}
                    disabled={!filteredProducts.length || productLoading}
                  >
                    Export JSON
                  </button>
                </div>

                <div className="grid gap-2 sm:grid-cols-[1fr_180px_160px]">
                  <input
                    className={inputClass}
                    placeholder="Search products..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                  />
                  <select
                    className={inputClass}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="">All Categories</option>
                    {categories.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                  <select
                    className={inputClass}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                  >
                    <option value="">All Statuses</option>
                    {Object.keys(statusStyles).map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {productLoading ? (
                <p className="border-t border-[#34435a] p-6">Loading products...</p>
              ) : productError ? (
                <div className="border-t border-[#34435a] p-6">
                  <p className="mb-3 text-[#fda4af]">{productError}</p>
                  <button
                    className={`${buttonClass} bg-[#d4af37] text-[#17130a] hover:bg-[#eac65a]`}
                    onClick={loadProducts}
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredProducts.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="border-y border-[#34435a] bg-[#141d2e] text-[#bbc8d8]">
                      <tr>
                        {[
                          "Product",
                          "Category",
                          "Price",
                          "Quantity",
                          "Status",
                          "Actions",
                        ].map((heading) => (
                          <th key={heading} className="px-4 py-3">
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#34435a]">
                      {filteredProducts.map((product) => {
                        const state = stockStatus(product.quantity);

                        return (
                          <tr
                            key={product.id}
                            className="hover:bg-[#202d42]"
                          >
                            <td className="px-4 py-3 font-semibold">
                              {product.name}
                            </td>
                            <td className="px-4 py-3">
                              {product.category}
                            </td>
                            <td className="px-4 py-3">
                              {currency.format(product.price)}
                            </td>
                            <td className="px-4 py-3">
                              {product.quantity}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[state]}`}
                              >
                                {state}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <button
                                className="mr-3 font-semibold text-[#e0ba52]"
                                onClick={() =>
                                  openProductDialog("edit", product)
                                }
                              >
                                Edit
                              </button>
                              <button
                                className="font-semibold text-[#fda4af]"
                                onClick={() =>
                                  openProductDialog("delete", product)
                                }
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="border-t border-[#34435a] p-6">No products found.</p>
              )}

              {!productLoading && !productError && (
                <p className="border-t border-[#34435a] px-4 py-3 text-xs text-[#a0aec0]">
                  Showing {filteredProducts.length} of {products.length} products
                </p>
              )}
            </section>
          </>
        )}

        {/* CUSTOMERS TAB */}
        {activeTab === "customers" && (
          <>
            <section className="rounded-3xl border border-[#6b5935] shadow-[0_16px_40px_#00000040] bg-gradient-to-br from-[#101b2e] via-[#1e2b40] to-[#3a3327] px-6 py-10 text-white sm:px-10">
              <p className="text-sm text-[#e7c979]">
                CUSTOMER MANAGEMENT
              </p>
              <h1 className="mt-2 text-3xl font-bold sm:text-5xl">
                Customers
              </h1>
              <p className="mt-3 text-sm text-[#dce3ed]">
                Manage all your customers in one place.
              </p>
              <button
                className={`${buttonClass} mt-6 bg-[#d4af37] text-[#17130a] hover:bg-[#eac65a]`}
                onClick={() => openCustomerDialog("create")}
                disabled={customerLoading || Boolean(customerError)}
              >
                + Add Customer
              </button>
            </section>

            <section className="grid gap-3 sm:grid-cols-3">
              {[
                ["Total Customers", customers.length],
                ["With Email", customers.filter((c) => c.email).length],
                [
                  "Cities",
                  new Set(customers.map((c) => c.city).filter(Boolean)).size,
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-[#34435a] bg-[#172235] p-5 shadow-[0_8px_24px_#00000030]"
                >
                  <p className="text-sm text-[#a0aec0]">{label}</p>
                  <p className="mt-2 text-3xl font-bold">
                    {customerLoading || customerError ? "—" : value}
                  </p>
                </div>
              ))}
            </section>

            <section className="overflow-hidden rounded-2xl border border-[#34435a] bg-[#172235] shadow-[0_8px_24px_#00000030]">
              <div className="space-y-4 p-4 sm:p-5">
                <h2 className="text-xl font-bold">Customer List</h2>
                <input
                  className={inputClass}
                  placeholder="Search name, phone, email or city..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                />
              </div>

              {customerLoading ? (
                <p className="border-t border-[#34435a] p-6">Loading customers...</p>
              ) : customerError ? (
                <div className="border-t border-[#34435a] p-6">
                  <p className="mb-3 text-[#fda4af]">{customerError}</p>
                  <button
                    className={`${buttonClass} bg-[#d4af37] text-[#17130a] hover:bg-[#eac65a]`}
                    onClick={loadCustomers}
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredCustomers.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="border-y border-[#34435a] bg-[#141d2e] text-[#bbc8d8]">
                      <tr>
                        {[
                          "Name",
                          "Phone",
                          "Email",
                          "City",
                          "Address",
                          "Actions",
                        ].map((heading) => (
                          <th key={heading} className="px-4 py-3">
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#34435a]">
                      {filteredCustomers.map((customer) => (
                        <tr
                          key={customer.id}
                          className="hover:bg-[#202d42]"
                        >
                          <td className="px-4 py-4 font-semibold">
                            {customer.name}
                          </td>
                          <td className="px-4 py-4">
                            {customer.phone}
                          </td>
                          <td className="px-4 py-4">
                            {customer.email || "—"}
                          </td>
                          <td className="px-4 py-4">
                            {customer.city || "—"}
                          </td>
                          <td className="px-4 py-4">
                            {customer.address || "—"}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4">
                            <button
                              className="mr-3 font-semibold text-[#e0ba52]"
                              onClick={() =>
                                openCustomerDialog("edit", customer)
                              }
                            >
                              Edit
                            </button>
                            <button
                              className="font-semibold text-[#fda4af]"
                              onClick={() =>
                                openCustomerDialog("delete", customer)
                              }
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="border-t border-[#34435a] p-6">No customers found.</p>
              )}

              {!customerLoading && !customerError && (
                <p className="border-t border-[#34435a] px-4 py-3 text-xs text-[#a0aec0]">
                  Showing {filteredCustomers.length} of {customers.length} customers
                </p>
              )}
            </section>
          </>
        )}

        {/* ORDERS TAB */}
        {activeTab === "orders" && (
          <>
            <section className="rounded-3xl border border-[#6b5935] shadow-[0_16px_40px_#00000040] bg-gradient-to-br from-[#101b2e] via-[#1e2b40] to-[#3a3327] px-6 py-10 text-white sm:px-10">
              <p className="text-sm text-[#e7c979]">
                ORDER MANAGEMENT
              </p>
              <h1 className="mt-2 text-3xl font-bold sm:text-5xl">
                Customer Orders
              </h1>
              <p className="mt-3 text-sm text-[#dce3ed]">
                Manage online and manual orders, products and deliveries.
              </p>
              <button
                className={`${buttonClass} mt-6 bg-[#d4af37] text-[#17130a] hover:bg-[#eac65a]`}
                onClick={() =>
                  Promise.all([
                    loadOrders(),
                    loadCustomers(),
                    loadProducts(),
                  ])
                }
                disabled={orderLoading}
              >
                Refresh Dashboard
              </button>
            </section>

            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                ["Total Orders", orders.length, "All orders"],
                ["Pending Orders", pendingOrders, "Awaiting confirmation"],
                ["Delivered Orders", deliveredOrders, "Successfully delivered"],
                [
                  "Total Sales",
                  currency.format(totalSales),
                  "Excluding cancelled orders",
                ],
              ].map(([label, value, detail]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-[#34435a] bg-[#172235] p-4 shadow-[0_8px_24px_#00000030] sm:p-5"
                >
                  <p className="text-sm text-[#a0aec0]">{label}</p>
                  <p className="mt-2 break-words text-xl font-bold sm:text-3xl">
                    {orderLoading || orderError ? "—" : value}
                  </p>
                  <p className="mt-1 text-xs text-[#a0aec0]">{detail}</p>
                </div>
              ))}
            </section>

            <section className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#34435a] bg-[#172235] p-5 shadow-[0_8px_24px_#00000030]">
                <p className="text-sm text-[#a0aec0]">Online Orders</p>
                <p className="mt-2 text-3xl font-bold text-[#93c5fd]">
                  {onlineOrders}
                </p>
              </div>
              <div className="rounded-2xl border border-[#34435a] bg-[#172235] p-5 shadow-[0_8px_24px_#00000030]">
                <p className="text-sm text-[#a0aec0]">Manual Orders</p>
                <p className="mt-2 text-3xl font-bold text-[#e0ba52]">
                  {manualOrders}
                </p>
              </div>
            </section>

            {/* UNLIMITED MULTIPLE PRODUCT MANUAL ORDER */}
            <section className="rounded-2xl border border-[#34435a] bg-[#172235] p-5 shadow-[0_8px_24px_#00000030] sm:p-6">
              <div className="mb-5">
                <p className="text-sm font-semibold text-[#e0ba52]">
                  ADMIN ORDER ENTRY
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  Create New Order
                </h2>
                <p className="mt-1 text-sm text-[#a0aec0]">
                  Select one customer and add unlimited products to a single order.
                </p>
              </div>

              {customerError || productError ? (
                <p className="rounded-xl bg-[#44232d] p-3 text-sm text-[#fda4af]">
                  Please fix customer or product loading errors first.
                </p>
              ) : customerLoading || productLoading ? (
                <p className="text-sm text-[#a0aec0]">
                  Loading customers and products...
                </p>
              ) : customers.length === 0 ? (
                <p className="rounded-xl bg-[#3c2d15] p-3 text-sm text-[#fcd58a]">
                  Add a customer first.
                </p>
              ) : products.every((p) => p.quantity <= 0) ? (
                <p className="rounded-xl bg-[#3c2d15] p-3 text-sm text-[#fcd58a]">
                  No products available in stock.
                </p>
              ) : (
                <form
                  onSubmit={createManualOrder}
                  className="space-y-5"
                >
                  {/* CUSTOMER */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Select Customer
                    </label>

                    <select
                      className={inputClass}
                      value={manualOrder.customerId}
                      onChange={(e) => {
                        setManualOrder((prev) => ({
                          ...prev,
                          customerId: e.target.value,
                        }));
                        setManualOrderError("");
                        setManualOrderSuccess("");
                      }}
                      required
                    >
                      <option value="">Choose Customer</option>
                      {customers.map((customer) => (
                        <option
                          key={customer.id}
                          value={customer.id}
                        >
                          {customer.name} - {customer.phone}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* PRODUCT HEADER */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#34435a] pt-5">
                    <div>
                      <h3 className="text-lg font-bold">
                        Order Products
                      </h3>
                      <p className="text-xs text-[#a0aec0]">
                        Add as many products as you need. Repeated products are also allowed.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addManualOrderItem}
                      className={`${buttonClass} bg-[#3b3020] text-[#edca69] hover:bg-[#50412a]`}
                    >
                      + Add Another Product
                    </button>
                  </div>

                  {/* PRODUCT ROWS */}
                  <div className="space-y-4">
                    {manualOrder.items.map((item, index) => {
                      const selectedProduct = products.find(
                        (p) => p.id === item.productId
                      );

                      return (
                        <div
                          key={index}
                          className="rounded-2xl border border-[#6b5935] bg-[#101a2b] p-4 shadow-[0_8px_24px_#00000030] sm:p-5"
                        >
                          <div className="mb-4 flex items-center justify-between">
                            <div>
                              <h4 className="font-bold text-[#f0d68a]">
                                Product #{index + 1}
                              </h4>
                              <p className="text-xs text-[#a0aec0]">
                                Select product and enter quantity
                              </p>
                            </div>

                            {manualOrder.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  removeManualOrderItem(index)
                                }
                                className="rounded-lg bg-[#44232d] px-3 py-2 text-sm font-semibold text-[#fda4af] hover:bg-[#58303d]"
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[#bbc8d8]">
                                Product
                              </label>

                              <select
                                className={inputClass}
                                value={item.productId}
                                onChange={(e) =>
                                  updateManualOrderItem(
                                    index,
                                    "productId",
                                    e.target.value
                                  )
                                }
                                required
                              >
                                <option value="">Choose Product</option>

                                {products
                                  .filter((p) => p.quantity > 0)
                                  .map((product) => (
                                    <option
                                      key={product.id}
                                      value={product.id}
                                    >
                                      {product.name} - {currency.format(product.price)} ({product.quantity} available)
                                    </option>
                                  ))}
                              </select>
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[#bbc8d8]">
                                Quantity
                              </label>

                              <input
                                className={inputClass}
                                type="number"
                                min="1"
                                step="1"
                                value={item.quantity}
                                onChange={(e) =>
                                  updateManualOrderItem(
                                    index,
                                    "quantity",
                                    e.target.value
                                  )
                                }
                                required
                              />
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[#bbc8d8]">
                                Subtotal
                              </label>

                              <div className="rounded-xl border border-[#6b5935] bg-[#172235] px-3 py-2.5 font-bold text-[#edca69]">
                                {currency.format(
                                  selectedProduct
                                    ? selectedProduct.price *
                                        (Number(item.quantity) || 0)
                                    : 0
                                )}
                              </div>
                            </div>
                          </div>

                          {selectedProduct && (
                            <p className="mt-3 rounded-lg bg-[#172235] p-3 text-xs text-[#bbc8d8]">
                              Available stock: {selectedProduct.quantity} units
                              {" | "}
                              Unit price: {currency.format(selectedProduct.price)}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* TOTAL */}
                  <div className="rounded-2xl border border-[#6b5935] bg-[#26251f] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#f0d68a]">
                          Total Order Amount
                        </p>
                        <p className="mt-1 text-xs text-[#a0aec0]">
                          {manualOrder.items.length} product row(s)
                        </p>
                      </div>

                      <p className="text-2xl font-bold text-[#edca69]">
                        {currency.format(manualOrderTotal)}
                      </p>
                    </div>
                  </div>

                  {manualOrderError && (
                    <p className="rounded-xl bg-[#44232d] p-3 text-sm text-[#fda4af]">
                      {manualOrderError}
                    </p>
                  )}

                  {manualOrderSuccess && (
                    <p className="rounded-xl bg-[#123c32] p-3 text-sm text-[#9de9c8]">
                      {manualOrderSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={manualOrderSaving}
                    className={`${buttonClass} w-full bg-[#047857] py-3 text-white hover:bg-[#065f46]`}
                  >
                    {manualOrderSaving
                      ? "Creating Order..."
                      : "✓ Create Complete Order"}
                  </button>
                </form>
              )}
            </section>

            {/* ALL ORDERS */}
            <section className="overflow-hidden rounded-2xl border border-[#34435a] bg-[#172235] shadow-[0_8px_24px_#00000030]">
              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">
                      All Customer Orders
                    </h2>
                    <p className="text-sm text-[#a0aec0]">
                      View complete customer and order information.
                    </p>
                  </div>

                  <span className="rounded-full bg-[#3b3020] px-3 py-1 text-sm font-semibold text-[#edca69]">
                    {filteredOrders.length} Orders
                  </span>
                </div>

                <input
                  className={inputClass}
                  placeholder="Search customer, phone, product or order..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                />
              </div>

              {orderLoading ? (
                <p className="border-t border-[#34435a] p-6 text-sm text-[#a0aec0]">
                  Loading orders...
                </p>
              ) : orderError ? (
                <div className="border-t border-[#34435a] p-6">
                  <p className="mb-3 text-sm text-[#fda4af]">
                    {orderError}
                  </p>
                  <button
                    className={`${buttonClass} bg-[#d4af37] text-[#17130a] hover:bg-[#eac65a]`}
                    onClick={loadOrders}
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="border-t border-[#34435a] p-10 text-center">
                  <div className="text-4xl">📦</div>
                  <h3 className="mt-3 font-bold">No Orders Found</h3>
                  <p className="mt-1 text-sm text-[#a0aec0]">
                    Orders will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-6 border-t border-[#34435a] bg-[#0d1625] p-4 sm:p-6">
                  {filteredOrders.map((order) => (
                    <article
                      key={order.id}
                      className={`overflow-hidden rounded-2xl border-2 bg-[#172235] shadow-[0_18px_42px_#00000075] ${
                        order.status === "Delivered"
                          ? "border-[#24866c]"
                          : order.status === "Cancelled"
                            ? "border-[#985063]"
                            : "border-[#9c8046]"
                      }`}
                    >
                      {/* ORDER HEADER */}
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#9c8046] bg-[#352d21] p-4 sm:p-5">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#f0d68a]">
                            Order Owner
                          </p>

                          <h3 className="mt-1 break-words rounded-lg bg-[#d4af37] px-3 py-2 text-xl font-bold text-[#17130a]">
                            {order.customerName ||
                              order.customer?.name ||
                              "Unknown Customer"}
                          </h3>

                          <p className="mt-2 text-xs font-semibold uppercase text-[#a0aec0]">
                            Order ID
                          </p>

                          <p className="mt-1 break-all text-sm font-bold text-[#edca69]">
                            #{order.id}
                          </p>

                          <p className="mt-1 text-xs text-[#a0aec0]">
                            {order.createdAt
                              ? new Date(order.createdAt).toLocaleString(
                                  "en-PK",
                                  {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                  }
                                )
                              : "Date unavailable"}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              order.source === "online"
                                ? "bg-[#173652] text-[#a5d8ff]"
                                : "bg-[#3b3020] text-[#edca69]"
                            }`}
                          >
                            {order.source === "online"
                              ? "Online Order"
                              : "Manual Order"}
                          </span>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              orderStatusStyles[order.status] ||
                              "bg-[#25334a] text-[#d1dae6]"
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-6 p-4 sm:p-5">
                        {/* CUSTOMER INFORMATION */}
                        <div>
                          <h3 className="mb-3 border-b border-[#34435a] pb-2 text-base font-bold text-[#f8fafc]">
                            Customer Information
                          </h3>

                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {[
                              [
                                "Customer Name",
                                order.customerName || order.customer?.name,
                              ],
                              [
                                "Phone Number",
                                order.phone || order.customer?.phone,
                              ],
                              [
                                "Email Address",
                                order.email || order.customer?.email,
                              ],
                              [
                                "City",
                                order.city || order.customer?.city,
                              ],
                              [
                                "Delivery Address",
                                order.address || order.customer?.address,
                              ],
                            ].map(([label, value]) => (
                              <div
                                key={label}
                                className="rounded-xl border border-[#35445a] bg-[#101a2b] p-3"
                              >
                                <p className="text-xs font-medium text-[#a0aec0]">
                                  {label}
                                </p>
                                <p className="mt-1 break-words font-semibold text-[#e2e8f0]">
                                  {value || "—"}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* ORDERED PRODUCTS */}
                        <div>
                          <h3 className="mb-3 border-b border-[#34435a] pb-2 text-base font-bold text-[#f8fafc]">
                            Ordered Products ({(order.items || []).length})
                          </h3>

                          <div className="overflow-x-auto rounded-xl border border-[#35445a]">
                            <table className="w-full min-w-[520px] text-left text-sm">
                              <thead className="bg-[#26251f] text-[#d1dae6]">
                                <tr>
                                  {[
                                    "Product",
                                    "Unit Price",
                                    "Quantity",
                                    "Subtotal",
                                  ].map((heading) => (
                                    <th
                                      key={heading}
                                      className="p-3 font-semibold"
                                    >
                                      {heading}
                                    </th>
                                  ))}
                                </tr>
                              </thead>

                              <tbody className="divide-y divide-[#35445a]">
                                {(order.items || []).map((item, index) => (
                                  <tr
                                    key={index}
                                    className="hover:bg-[#202d42]"
                                  >
                                    <td className="p-3 font-semibold text-[#e2e8f0]">
                                      {item.productName}
                                    </td>
                                    <td className="whitespace-nowrap p-3">
                                      {currency.format(item.price || 0)}
                                    </td>
                                    <td className="p-3 font-semibold">
                                      {item.quantity}
                                    </td>
                                    <td className="whitespace-nowrap p-3 font-semibold text-[#edca69]">
                                      {currency.format(item.subtotal || 0)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* ORDER TOTAL */}
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#6b5935] bg-[#26251f] p-4">
                          <div>
                            <p className="text-xs font-medium text-[#a0aec0]">
                              Payment Status
                            </p>
                            <p className="mt-1 font-semibold text-[#f8fafc]">
                              {order.paymentStatus || "Unpaid"}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-xs font-medium text-[#a0aec0]">
                              Total Order Amount
                            </p>
                            <p className="mt-1 text-xl font-bold text-[#edca69]">
                              {currency.format(order.totalAmount || 0)}
                            </p>
                          </div>
                        </div>

                        {/* UPDATE STATUS */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#35445a] pt-4">
                          <div>
                            <p className="font-semibold">
                              Update Order Status
                            </p>
                            <p className="text-xs text-[#a0aec0]">
                              Manage order progress.
                            </p>
                          </div>

                          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                          <select
                            aria-label="Update order status"
                            className={`${inputClass} sm:w-48`}
                            value={order.status}
                            onChange={(e) =>
                              updateOrderStatus(order.id, e.target.value)
                            }
                            disabled={
                              orderStatusUpdating !== null ||
                              order.status === "Cancelled"
                            }
                          >
                            {[
                              "Pending",
                              "Confirmed",
                              "Shipped",
                              "Delivered",
                              "Cancelled",
                            ].map((status) => (
                              <option key={status}>{status}</option>
                            ))}
                          </select>
                          {order.status !== "Delivered" && order.status !== "Cancelled" && (
                            <button
                              type="button"
                              disabled={orderStatusUpdating !== null}
                              onClick={() => updateOrderStatus(order.id, "Delivered")}
                              className={`${buttonClass} w-full bg-[#047857] text-white hover:bg-[#065f46] sm:w-auto`}
                            >
                              {orderStatusUpdating === order.id ? "Updating..." : "✓ Complete Order"}
                            </button>
                          )}
                          </div>
                        </div>

                        {orderStatusUpdating === order.id && (
                          <p className="text-right text-xs text-[#e0ba52]">
                            Updating order...
                          </p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {!orderLoading && !orderError && (
                <p className="border-t border-[#34435a] px-4 py-3 text-xs text-[#a0aec0]">
                  Showing {filteredOrders.length} of {orders.length} orders.
                </p>
              )}
            </section>
          </>
        )}
      </main>

      {orderSuccess && (
        <OrderSuccessDialog
          success={orderSuccess}
          onClose={() => setOrderSuccess(null)}
        />
      )}

      {/* PRODUCT DIALOG */}
      {productDialog && (
        <dialog
          open
          className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-[#40516a] bg-[#172235] p-5 text-[#f8fafc] shadow-2xl backdrop:bg-slate-950/50"
          onCancel={(e) => {
            e.preventDefault();
            if (!productSaving) setProductDialog(null);
          }}
        >
          <form onSubmit={saveProduct} className="space-y-4">
            <h2 className="text-xl font-bold">
              {{
                create: "Add Product",
                edit: "Edit Product",
                delete: "Delete Product",
              }[productDialog.type]}
            </h2>

            {productDialog.type === "delete" ? (
              <p className="text-sm text-[#bbc8d8]">
                Remove <strong>{productDialog.product.name}</strong> from inventory?
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { key: "name", label: "Product Name" },
                  { key: "category", label: "Category" },
                  { key: "price", label: "Price (PKR)", step: "0.01" },
                  { key: "quantity", label: "Quantity", step: "1" },
                ].map(({ key, label, step }) => (
                  <label
                    key={key}
                    className="grid gap-1 text-sm font-medium"
                  >
                    {label}
                    <input
                      className={inputClass}
                      type={step ? "number" : "text"}
                      min={step ? 0 : undefined}
                      step={step}
                      value={productForm[key]}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          [key]: e.target.value,
                        })
                      }
                      required
                      disabled={productSaving}
                    />
                  </label>
                ))}
              </div>
            )}

            {productFormError && (
              <p className="text-sm text-[#fda4af]">
                {productFormError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={`${buttonClass} border border-[#34435a]`}
                disabled={productSaving}
                onClick={() => setProductDialog(null)}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={productSaving}
                className={`${buttonClass} ${
                  productDialog.type === "delete"
                    ? "bg-[#be3453] text-white hover:bg-[#a82d47]"
                    : "bg-[#d4af37] text-[#17130a] hover:bg-[#eac65a]"
                }`}
              >
                {productSaving
                  ? "Saving..."
                  : productDialog.type === "delete"
                    ? "Delete Product"
                    : "Save Product"}
              </button>
            </div>
          </form>
        </dialog>
      )}

      {/* CUSTOMER DIALOG */}
      {customerDialog && (
        <dialog
          open
          className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-[#40516a] bg-[#172235] p-5 text-[#f8fafc] shadow-2xl backdrop:bg-slate-950/50"
          onCancel={(e) => {
            e.preventDefault();
            if (!customerSaving) setCustomerDialog(null);
          }}
        >
          <form onSubmit={saveCustomer} className="space-y-4">
            <h2 className="text-xl font-bold">
              {{
                create: "Add New Customer",
                edit: "Edit Customer",
                delete: "Delete Customer",
              }[customerDialog.type]}
            </h2>

            {customerDialog.type === "delete" ? (
              <p className="text-sm text-[#bbc8d8]">
                Are you sure you want to delete{" "}
                <strong>{customerDialog.customer.name}</strong>?
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    key: "name",
                    label: "Customer Name",
                    required: true,
                  },
                  {
                    key: "phone",
                    label: "Phone Number",
                    required: true,
                  },
                  {
                    key: "email",
                    label: "Email Address",
                    type: "email",
                  },
                  { key: "city", label: "City" },
                ].map(({ key, label, required, type }) => (
                  <label
                    key={key}
                    className="grid gap-1 text-sm font-medium"
                  >
                    {label}
                    <input
                      className={inputClass}
                      type={type || "text"}
                      value={customerForm[key]}
                      onChange={(e) =>
                        setCustomerForm({
                          ...customerForm,
                          [key]: e.target.value,
                        })
                      }
                      required={required}
                      disabled={customerSaving}
                    />
                  </label>
                ))}

                <label className="grid gap-1 text-sm font-medium sm:col-span-2">
                  Address
                  <textarea
                    className={inputClass}
                    rows={3}
                    value={customerForm.address}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        address: e.target.value,
                      })
                    }
                    disabled={customerSaving}
                  />
                </label>
              </div>
            )}

            {customerFormError && (
              <p className="text-sm text-[#fda4af]">
                {customerFormError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={`${buttonClass} border border-[#34435a]`}
                disabled={customerSaving}
                onClick={() => setCustomerDialog(null)}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={customerSaving}
                className={`${buttonClass} ${
                  customerDialog.type === "delete"
                    ? "bg-[#be3453] text-white hover:bg-[#a82d47]"
                    : "bg-[#d4af37] text-[#17130a] hover:bg-[#eac65a]"
                }`}
              >
                {customerSaving
                  ? "Saving..."
                  : customerDialog.type === "delete"
                    ? "Delete Customer"
                    : customerDialog.type === "edit"
                      ? "Update Customer"
                      : "Save Customer"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}
