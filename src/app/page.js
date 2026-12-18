
"use client";

import { useEffect, useState } from "react";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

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
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100";

const buttonClass =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50";

function stockStatus(quantity) {
  if (quantity === 0) return "Out of stock";
  if (quantity <= 8) return "Low stock";
  return "In stock";
}

const statusStyles = {
  "In stock": "bg-emerald-50 text-emerald-800",
  "Low stock": "bg-amber-50 text-amber-800",
  "Out of stock": "bg-rose-50 text-rose-800",
};

const orderStatusStyles = {
  Pending: "bg-amber-100 text-amber-800",
  Confirmed: "bg-blue-100 text-blue-800",
  Shipped: "bg-violet-100 text-violet-800",
  Delivered: "bg-emerald-100 text-emerald-800",
  Cancelled: "bg-rose-100 text-rose-800",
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

      await Promise.all([loadOrders(), loadProducts()]);
    } catch (error) {
      setOrderError(error.message);
      await loadOrders();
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
    <div className="min-h-screen bg-[#f7f6fb] text-slate-900">
      {/* HEADER */}
      <header className="border-b border-violet-100 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-2.5 text-xl font-bold">
            <span className="grid size-9 place-items-center rounded-xl bg-violet-700 text-white">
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
                    ? "bg-violet-700 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-violet-50"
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
            <section className="rounded-3xl bg-gradient-to-br from-[#1f1238] via-[#45248b] to-[#7648e7] px-6 py-10 text-white sm:px-10">
              <h1 className="text-3xl font-bold sm:text-5xl">
                Inventory Overview
              </h1>
              <p className="mt-3 text-sm text-violet-100">
                Track products, stock levels and inventory value.
              </p>
              <button
                className={`${buttonClass} mt-6 bg-white text-violet-900`}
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
                  className="rounded-2xl border border-violet-100 bg-white p-4 shadow-sm sm:p-5"
                >
                  <p className="text-sm text-slate-500">{label}</p>
                  <p className="mt-2 break-words text-xl font-bold sm:text-3xl">
                    {productLoading || productError ? "—" : value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{detail}</p>
                </div>
              ))}
            </section>

            <section className="overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-sm">
              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">Products</h2>
                    <p className="text-sm text-slate-500">
                      Manage your catalog.
                    </p>
                  </div>
                  <button
                    className={`${buttonClass} border border-slate-200`}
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
                <p className="border-t p-6">Loading products...</p>
              ) : productError ? (
                <div className="border-t p-6">
                  <p className="mb-3 text-rose-700">{productError}</p>
                  <button
                    className={`${buttonClass} bg-violet-700 text-white`}
                    onClick={loadProducts}
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredProducts.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="border-y bg-[#f8f7fc] text-slate-600">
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
                    <tbody className="divide-y">
                      {filteredProducts.map((product) => {
                        const state = stockStatus(product.quantity);

                        return (
                          <tr
                            key={product.id}
                            className="hover:bg-violet-50/40"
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
                                className="mr-3 font-semibold text-violet-700"
                                onClick={() =>
                                  openProductDialog("edit", product)
                                }
                              >
                                Edit
                              </button>
                              <button
                                className="font-semibold text-rose-700"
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
                <p className="border-t p-6">No products found.</p>
              )}

              {!productLoading && !productError && (
                <p className="border-t px-4 py-3 text-xs text-slate-500">
                  Showing {filteredProducts.length} of {products.length} products
                </p>
              )}
            </section>
          </>
        )}

        {/* CUSTOMERS TAB */}
        {activeTab === "customers" && (
          <>
            <section className="rounded-3xl bg-gradient-to-br from-[#1f1238] via-[#45248b] to-[#7648e7] px-6 py-10 text-white sm:px-10">
              <p className="text-sm text-violet-200">
                CUSTOMER MANAGEMENT
              </p>
              <h1 className="mt-2 text-3xl font-bold sm:text-5xl">
                Customers
              </h1>
              <p className="mt-3 text-sm text-violet-100">
                Manage all your customers in one place.
              </p>
              <button
                className={`${buttonClass} mt-6 bg-white text-violet-900`}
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
                  className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm"
                >
                  <p className="text-sm text-slate-500">{label}</p>
                  <p className="mt-2 text-3xl font-bold">
                    {customerLoading || customerError ? "—" : value}
                  </p>
                </div>
              ))}
            </section>

            <section className="overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-sm">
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
                <p className="border-t p-6">Loading customers...</p>
              ) : customerError ? (
                <div className="border-t p-6">
                  <p className="mb-3 text-rose-700">{customerError}</p>
                  <button
                    className={`${buttonClass} bg-violet-700 text-white`}
                    onClick={loadCustomers}
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredCustomers.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="border-y bg-[#f8f7fc] text-slate-600">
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
                    <tbody className="divide-y">
                      {filteredCustomers.map((customer) => (
                        <tr
                          key={customer.id}
                          className="hover:bg-violet-50/40"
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
                              className="mr-3 font-semibold text-violet-700"
                              onClick={() =>
                                openCustomerDialog("edit", customer)
                              }
                            >
                              Edit
                            </button>
                            <button
                              className="font-semibold text-rose-700"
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
                <p className="border-t p-6">No customers found.</p>
              )}

              {!customerLoading && !customerError && (
                <p className="border-t px-4 py-3 text-xs text-slate-500">
                  Showing {filteredCustomers.length} of {customers.length} customers
                </p>
              )}
            </section>
          </>
        )}

        {/* ORDERS TAB */}
        {activeTab === "orders" && (
          <>
            <section className="rounded-3xl bg-gradient-to-br from-[#1f1238] via-[#45248b] to-[#7648e7] px-6 py-10 text-white sm:px-10">
              <p className="text-sm text-violet-200">
                ORDER MANAGEMENT
              </p>
              <h1 className="mt-2 text-3xl font-bold sm:text-5xl">
                Customer Orders
              </h1>
              <p className="mt-3 text-sm text-violet-100">
                Manage online and manual orders, products and deliveries.
              </p>
              <button
                className={`${buttonClass} mt-6 bg-white text-violet-900`}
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
                  className="rounded-2xl border border-violet-100 bg-white p-4 shadow-sm sm:p-5"
                >
                  <p className="text-sm text-slate-500">{label}</p>
                  <p className="mt-2 break-words text-xl font-bold sm:text-3xl">
                    {orderLoading || orderError ? "—" : value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{detail}</p>
                </div>
              ))}
            </section>

            <section className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Online Orders</p>
                <p className="mt-2 text-3xl font-bold text-blue-700">
                  {onlineOrders}
                </p>
              </div>
              <div className="rounded-2xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Manual Orders</p>
                <p className="mt-2 text-3xl font-bold text-violet-700">
                  {manualOrders}
                </p>
              </div>
            </section>

            {/* UNLIMITED MULTIPLE PRODUCT MANUAL ORDER */}
            <section className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5">
                <p className="text-sm font-semibold text-violet-700">
                  ADMIN ORDER ENTRY
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  Create New Order
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Select one customer and add unlimited products to a single order.
                </p>
              </div>

              {customerError || productError ? (
                <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                  Please fix customer or product loading errors first.
                </p>
              ) : customerLoading || productLoading ? (
                <p className="text-sm text-slate-500">
                  Loading customers and products...
                </p>
              ) : customers.length === 0 ? (
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                  Add a customer first.
                </p>
              ) : products.every((p) => p.quantity <= 0) ? (
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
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
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                    <div>
                      <h3 className="text-lg font-bold">
                        Order Products
                      </h3>
                      <p className="text-xs text-slate-500">
                        Add as many products as you need. Repeated products are also allowed.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addManualOrderItem}
                      className={`${buttonClass} bg-violet-100 text-violet-800 hover:bg-violet-200`}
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
                          className="rounded-2xl border border-violet-200 bg-slate-50 p-4 shadow-sm sm:p-5"
                        >
                          <div className="mb-4 flex items-center justify-between">
                            <div>
                              <h4 className="font-bold text-violet-900">
                                Product #{index + 1}
                              </h4>
                              <p className="text-xs text-slate-500">
                                Select product and enter quantity
                              </p>
                            </div>

                            {manualOrder.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  removeManualOrderItem(index)
                                }
                                className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-100"
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-600">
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
                              <label className="mb-1 block text-xs font-semibold text-slate-600">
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
                              <label className="mb-1 block text-xs font-semibold text-slate-600">
                                Subtotal
                              </label>

                              <div className="rounded-xl border border-violet-200 bg-white px-3 py-2.5 font-bold text-violet-800">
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
                            <p className="mt-3 rounded-lg bg-white p-3 text-xs text-slate-600">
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
                  <div className="rounded-2xl border border-violet-200 bg-violet-50 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-violet-900">
                          Total Order Amount
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {manualOrder.items.length} product row(s)
                        </p>
                      </div>

                      <p className="text-2xl font-bold text-violet-800">
                        {currency.format(manualOrderTotal)}
                      </p>
                    </div>
                  </div>

                  {manualOrderError && (
                    <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                      {manualOrderError}
                    </p>
                  )}

                  {manualOrderSuccess && (
                    <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
                      {manualOrderSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={manualOrderSaving}
                    className={`${buttonClass} w-full bg-violet-700 py-3 text-white hover:bg-violet-800`}
                  >
                    {manualOrderSaving
                      ? "Creating Order..."
                      : "+ Create Complete Order"}
                  </button>
                </form>
              )}
            </section>

            {/* ALL ORDERS */}
            <section className="overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-sm">
              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">
                      All Customer Orders
                    </h2>
                    <p className="text-sm text-slate-500">
                      View complete customer and order information.
                    </p>
                  </div>

                  <span className="rounded-full bg-violet-100 px-3 py-1 text-sm font-semibold text-violet-800">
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
                <p className="border-t p-6 text-sm text-slate-500">
                  Loading orders...
                </p>
              ) : orderError ? (
                <div className="border-t p-6">
                  <p className="mb-3 text-sm text-rose-700">
                    {orderError}
                  </p>
                  <button
                    className={`${buttonClass} bg-violet-700 text-white`}
                    onClick={loadOrders}
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="border-t p-10 text-center">
                  <div className="text-4xl">📦</div>
                  <h3 className="mt-3 font-bold">No Orders Found</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Orders will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-6 border-t bg-slate-50/70 p-4 sm:p-6">
                  {filteredOrders.map((order) => (
                    <article
                      key={order.id}
                      className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-white shadow-md"
                    >
                      {/* ORDER HEADER */}
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-violet-100 bg-white p-4 sm:p-5">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
                            Customer Order
                          </p>

                          <h3 className="mt-1 break-words text-xl font-bold text-slate-900">
                            {order.customerName ||
                              order.customer?.name ||
                              "Unknown Customer"}
                          </h3>

                          <p className="mt-2 text-xs font-semibold uppercase text-slate-500">
                            Order ID
                          </p>

                          <p className="mt-1 break-all text-sm font-bold text-violet-800">
                            #{order.id}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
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
                                ? "bg-blue-100 text-blue-800"
                                : "bg-violet-100 text-violet-800"
                            }`}
                          >
                            {order.source === "online"
                              ? "Online Order"
                              : "Manual Order"}
                          </span>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              orderStatusStyles[order.status] ||
                              "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-6 p-4 sm:p-5">
                        {/* CUSTOMER INFORMATION */}
                        <div>
                          <h3 className="mb-3 border-b pb-2 text-base font-bold text-slate-900">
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
                                className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                              >
                                <p className="text-xs font-medium text-slate-500">
                                  {label}
                                </p>
                                <p className="mt-1 break-words font-semibold text-slate-800">
                                  {value || "—"}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* ORDERED PRODUCTS */}
                        <div>
                          <h3 className="mb-3 border-b pb-2 text-base font-bold text-slate-900">
                            Ordered Products ({(order.items || []).length})
                          </h3>

                          <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full min-w-[520px] text-left text-sm">
                              <thead className="bg-violet-50 text-slate-700">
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

                              <tbody className="divide-y divide-slate-200">
                                {(order.items || []).map((item, index) => (
                                  <tr
                                    key={index}
                                    className="hover:bg-violet-50/50"
                                  >
                                    <td className="p-3 font-semibold text-slate-800">
                                      {item.productName}
                                    </td>
                                    <td className="whitespace-nowrap p-3">
                                      {currency.format(item.price || 0)}
                                    </td>
                                    <td className="p-3 font-semibold">
                                      {item.quantity}
                                    </td>
                                    <td className="whitespace-nowrap p-3 font-semibold text-violet-800">
                                      {currency.format(item.subtotal || 0)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* ORDER TOTAL */}
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-violet-200 bg-violet-50 p-4">
                          <div>
                            <p className="text-xs font-medium text-slate-500">
                              Payment Status
                            </p>
                            <p className="mt-1 font-semibold text-slate-900">
                              {order.paymentStatus || "Unpaid"}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-xs font-medium text-slate-500">
                              Total Order Amount
                            </p>
                            <p className="mt-1 text-xl font-bold text-violet-800">
                              {currency.format(order.totalAmount || 0)}
                            </p>
                          </div>
                        </div>

                        {/* UPDATE STATUS */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                          <div>
                            <p className="font-semibold">
                              Update Order Status
                            </p>
                            <p className="text-xs text-slate-500">
                              Manage order progress.
                            </p>
                          </div>

                          <select
                            className={`${inputClass} max-w-56`}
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
                        </div>

                        {orderStatusUpdating === order.id && (
                          <p className="text-right text-xs text-violet-700">
                            Updating order...
                          </p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {!orderLoading && !orderError && (
                <p className="border-t px-4 py-3 text-xs text-slate-500">
                  Showing {filteredOrders.length} of {orders.length} orders.
                </p>
              )}
            </section>
          </>
        )}
      </main>

      {/* PRODUCT DIALOG */}
      {productDialog && (
        <dialog
          open
          className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-slate-950/50"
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
              <p className="text-sm text-slate-600">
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
              <p className="text-sm text-rose-700">
                {productFormError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={`${buttonClass} border`}
                disabled={productSaving}
                onClick={() => setProductDialog(null)}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={productSaving}
                className={`${buttonClass} text-white ${
                  productDialog.type === "delete"
                    ? "bg-rose-700"
                    : "bg-violet-700"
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
          className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-slate-950/50"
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
              <p className="text-sm text-slate-600">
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
              <p className="text-sm text-rose-700">
                {customerFormError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={`${buttonClass} border`}
                disabled={customerSaving}
                onClick={() => setCustomerDialog(null)}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={customerSaving}
                className={`${buttonClass} text-white ${
                  customerDialog.type === "delete"
                    ? "bg-rose-700"
                    : "bg-violet-700"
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
