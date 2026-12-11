"use client";

import { useEffect, useState } from "react";

const API = "https://new-small-inventory-backend.vercel.app/api/products";
const EMPTY_FORM = { name: "", category: "", price: "", quantity: "" };

const currency = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 2,
});

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100";
const buttonClass =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 disabled:opacity-50";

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

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    cache: "no-store",
    ...options,
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok || data === null) {
    throw new Error(
      data?.error || "Could not load or save inventory. Check the products API."
    );
  }

  return data;
}
  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok || data === null) {
    throw new Error(data?.error || "Could not load or save inventory. Check the products API.");
  }

  return data;
}

export default function InventoryPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");   
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadProducts() {
    setLoading(true);
    setLoadError("");

    try {
      const data = await request("");
      if (!Array.isArray(data)) throw new Error("The products API must return an array.");
      setProducts(data);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const categories = [...new Set(products.map((product) => product.category))].sort();
  const term = search.trim().toLowerCase();
  const filtered = products.filter((product) => {
    return (
      (!category || product.category === category) &&
      (!stock || stockStatus(product.quantity) === stock) &&
      `${product.name} ${product.category}`.toLowerCase().includes(term)
    );
  });

  const stats = [
    ["Products", products.length, `${categories.length} categories`, "bg-violet-100 text-violet-700"],
    [
      "Inventory value",
      currency.format(products.reduce((sum, item) => sum + item.price * item.quantity, 0)),
      "Price × quantity in stock",
      "bg-emerald-100 text-emerald-700",
    ],
    ["Low stock", products.filter((item) => stockStatus(item.quantity) === "Low stock").length, "1–8 units remaining", "bg-amber-100 text-amber-700"],
    ["Out of stock", products.filter((item) => item.quantity === 0).length, "0 units remaining", "bg-rose-100 text-rose-700"],
  ];

  function openDialog(type, product = null) {
    setForm(product ? {
      name: product.name,
      category: product.category,
      price: String(product.price),
      quantity: String(product.quantity),
    } : EMPTY_FORM);
    setFormError("");
    setDialog({ type, product });
  }

  async function saveProduct(event) {
    event.preventDefault();
    if (saving) return;

    const id = dialog.product?.id;
    const path = id == null ? "" : `/${encodeURIComponent(id)}`;
    setSaving(true);
    setFormError("");

    try {
      if (dialog.type === "delete") {
        await request(path, { method: "DELETE" });
        setProducts((items) => items.filter((item) => item.id !== id));
      } else {
        const fields = {
          name: form.name.trim(),
          category: form.category.trim(),
          price: Number(form.price),
          quantity: Number(form.quantity),
        };
        if (!fields.name || !fields.category) throw new Error("Enter a product name and category.");

        const product = await request(path, {
          method: id == null ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fields),
        });

        setProducts((items) =>
          id == null ? [...items, product] : items.map((item) => item.id === id ? product : item)
        );
      }

      setDialog(null);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }

  function exportJson() {
    const file = new Blob([JSON.stringify(filtered, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "products.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="min-h-screen bg-[#f7f6fb] text-slate-900">
      <header className="border-b border-violet-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
            <span className="grid size-9 place-items-center rounded-xl bg-violet-700 text-sm text-white">SF</span>
            StoreFlow
          </div>
          <span className="text-sm font-medium text-slate-600">Inventory</span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-8">
        <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#1f1238] via-[#45248b] to-[#7648e7] px-6 py-9 text-white sm:px-10 sm:py-12">
          <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-12 -z-10 size-72 rotate-12 rounded-[3rem] border border-white/20 bg-white/5 sm:right-12">
            <div className="absolute inset-7 rounded-[2.5rem] border border-white/20" />
            <div className="absolute inset-14 rounded-[2rem] border border-white/20" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Inventory overview</h1>
          <p className="mt-3 max-w-lg text-sm text-violet-100 sm:text-base">
            Track products, check stock levels, and keep your catalog up to date.
          </p>
          <button
            className={`${buttonClass} mt-6 bg-white text-violet-900 hover:bg-violet-100`}
            onClick={() => openDialog("create")}
            disabled={loading || Boolean(loadError)}
          >
            + Add product
          </button>
        </section>

        <section aria-label="Inventory summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map(([label, value, detail, color]) => (
            <div key={label} className="min-w-0 rounded-2xl border border-violet-100 bg-white p-4 shadow-sm sm:p-5">
              <span className={`mb-3 block h-2 w-9 rounded-full ${color}`} />
              <p className="text-sm font-medium text-slate-600">{label}</p>
              <p className="mt-1 break-words text-xl font-bold tracking-tight sm:text-3xl">
                {loading || loadError ? "—" : value}
              </p>
              <p className="mt-1 text-xs text-slate-600">{detail}</p>
            </div>
          ))}
        </section>

        <section className="overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-sm">
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Products</h2>
                <p className="text-sm text-slate-600">Manage your product catalog.</p>
              </div>
              <button
                className={`${buttonClass} border border-slate-200 hover:bg-slate-50`}
                onClick={exportJson}
                disabled={loading || Boolean(loadError) || !filtered.length}
              >
                Export JSON
              </button>
            </div>

            <div className="grid gap-2 sm:grid-cols-[1fr_180px_160px]">
              <input className={inputClass} aria-label="Search products" placeholder="Search products…" value={search} onChange={(event) => setSearch(event.target.value)} />
              <select className={inputClass} aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">All categories</option>
                {categories.map((name) => <option key={name}>{name}</option>)}
              </select>
              <select className={inputClass} aria-label="Filter by stock status" value={stock} onChange={(event) => setStock(event.target.value)}>
                <option value="">All statuses</option>
                {Object.keys(statusStyles).map((name) => <option key={name}>{name}</option>)}
              </select>
            </div>
          </div>

          {loading ? (
            <p className="border-t border-slate-100 p-6 text-sm text-slate-600" role="status">Loading products…</p>
          ) : loadError ? (
            <div className="border-t border-slate-100 p-6" role="alert">
              <p className="mb-3 text-sm text-rose-700">{loadError}</p>
              <button className={`${buttonClass} bg-violet-700 text-white`} onClick={loadProducts}>Try again</button>
            </div>
          ) : filtered.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-y border-slate-100 bg-[#f8f7fc] text-slate-600">
                  <tr>
                    {["Product", "Category", "Price", "Quantity", "Status", "Actions"].map((heading) => (
                      <th key={heading} scope="col" className="px-4 py-3 font-semibold">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((product) => {
                    const state = stockStatus(product.quantity);
                    return (
                      <tr key={product.id} className="hover:bg-violet-50/40">
                        <td className="px-4 py-3 font-semibold">{product.name}</td>
                        <td className="px-4 py-3 text-slate-600">{product.category}</td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums">{currency.format(product.price)}</td>
                        <td className="px-4 py-3 tabular-nums">{product.quantity}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[state]}`}>{state}</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <button className="mr-3 font-semibold text-violet-700 hover:underline" aria-label={`Edit ${product.name}`} onClick={() => openDialog("edit", product)}>Edit</button>
                          <button className="font-semibold text-rose-700 hover:underline" aria-label={`Delete ${product.name}`} onClick={() => openDialog("delete", product)}>Delete</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="border-t border-slate-100 p-6 text-sm text-slate-600">
              {products.length ? "No products match your filters." : "Your inventory is empty."}
            </p>
          )}

          {!loading && !loadError && (
            <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
              Showing {filtered.length} of {products.length} products
            </p>
          )}
        </section>
      </main>

      {dialog && (
        <dialog
          ref={(element) => {
            if (element && !element.open) element.showModal();
          }}
          aria-labelledby="product-dialog-title"
          className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-slate-950/50"
          onCancel={(event) => {
            event.preventDefault();
            if (!saving) setDialog(null);
          }}
        >
          <form onSubmit={saveProduct} className="space-y-4">
            <h2 id="product-dialog-title" className="text-xl font-bold">
              {{ create: "Add product", edit: "Edit product", delete: "Delete product" }[dialog.type]}
            </h2>

            {dialog.type === "delete" ? (
              <p className="text-sm text-slate-600">Remove <strong>{dialog.product.name}</strong> from inventory?</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { key: "name", label: "Product name" },
                  { key: "category", label: "Category" },
                  { key: "price", label: "Price (PKR)", step: "0.01" },
                  { key: "quantity", label: "Quantity", step: "1" },
                ].map(({ key, label, step }) => (
                  <label key={key} className="grid gap-1 text-sm font-medium">
                    {label}
                    <input
                      className={inputClass}
                      type={step ? "number" : "text"}
                      min={step ? 0 : undefined}
                      step={step}
                      list={key === "category" ? "product-categories" : undefined}
                      value={form[key]}
                      onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                      required
                      disabled={saving}
                    />
                  </label>
                ))}
                <datalist id="product-categories">
                  {categories.map((name) => <option key={name} value={name} />)}
                </datalist>
              </div>
            )}

            {formError && <p role="alert" className="text-sm text-rose-700">{formError}</p>}

            <div className="flex justify-end gap-2">
              <button type="button" className={`${buttonClass} border border-slate-200 hover:bg-slate-50`} disabled={saving} onClick={() => setDialog(null)}>Cancel</button>
              <button
                type="submit"
                disabled={saving}
                className={`${buttonClass} text-white ${dialog.type === "delete" ? "bg-rose-700 hover:bg-rose-800" : "bg-violet-700 hover:bg-violet-800"}`}
              >
                {saving ? "Saving…" : dialog.type === "delete" ? "Delete product" : "Save product"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}