"use client";

import { useEffect, useRef, useState } from "react";

const BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  
  "https://new-small-inventory-backend.vercel.app"

).replace(/\/+$/, "");

const PRODUCT_API = `${BASE_URL}/api/products`;
const CUSTOMER_API = `${BASE_URL}/api/customers`;
const ORDER_API = `${BASE_URL}/api/orders`;
const SUPPLIER_API = `${BASE_URL}/api/suppliers`;


// Set NEXT_PUBLIC_USE_LIVE_API=true in .env.local to use your original backend.
// Otherwise, demo records are saved in this browser and restored on reload.
const USE_LIVE_API = true;
const AUTH_API = `${BASE_URL}/api/auth`;
let accessToken = "";

const bakeryCatalog = [
  ["Chocolate Fudge Cake", "Cakes", 1850, 18],
  ["Butter Croissant", "Pastries", 220, 42],
  ["Sourdough Loaf", "Breads", 480, 24],
  ["Red Velvet Cupcake", "Cupcakes", 190, 36],
  ["Chocolate Chip Cookies", "Cookies", 120, 56],
  ["Glazed Doughnut", "Doughnuts", 160, 7],
  ["Blueberry Muffin", "Muffins", 230, 15],
  ["French Baguette", "Breads", 320, 5],
  ["Cinnamon Roll", "Pastries", 280, 12],
  ["Strawberry Cheesecake", "Cakes", 2100, 0],
  ["Almond Biscotti", "Cookies", 150, 28],
  ["Vanilla Cupcake", "Cupcakes", 175, 34],
];
const seedCustomers = [
  {id:"C-101",name:"Ayesha Khan",phone:"0300-0000101",email:"ayesha@example.com",city:"Islamabad",address:"Demo address, F-8"},
  {id:"C-102",name:"Ahmed Ali",phone:"0300-0000102",email:"ahmed@example.com",city:"Rawalpindi",address:"Demo address, Satellite Town"},
  {id:"C-103",name:"Sara Malik",phone:"0300-0000103",email:"sara@example.com",city:"Wah Cantt",address:"Demo address, New City"},
  {id:"C-104",name:"Usman Raza",phone:"0300-0000104",email:"usman@example.com",city:"Islamabad",address:"Demo address, G-11"},
];
const seedSuppliers = [
  {id:"S-101",name:"Demo Mill & Grains",contactPerson:"Sample contact",phone:"0300-0000201",email:"mill@example.com",city:"Rawalpindi",address:"Demo address",materials:"Flour, whole wheat",status:"Active",paymentTerms:"30 days",notes:""},
  {id:"S-102",name:"Demo Dairy Supply",contactPerson:"Sample contact",phone:"0300-0000202",email:"dairy@example.com",city:"Islamabad",address:"Demo address",materials:"Butter, cream, milk",status:"Active",paymentTerms:"Cash on delivery",notes:""},
  {id:"S-103",name:"Demo Packaging Co.",contactPerson:"Sample contact",phone:"0300-0000203",email:"packaging@example.com",city:"Wah Cantt",address:"Demo address",materials:"Cake boxes, paper bags",status:"Inactive",paymentTerms:"",notes:""}
];
const seedProducts = bakeryCatalog.map(([name,category,price,quantity], i) => ({id:"B-"+(101+i),name,category,price,quantity}));
function makeOrder(id, customer, rows, status="Pending", source="manual", createdAt="2026-12-21T09:00:00+05:00"){
  return {id,customerId:customer.id,customerName:customer.name,phone:customer.phone,email:customer.email,city:customer.city,address:customer.address,items:rows,status,source,createdAt,paymentStatus:"Unpaid",totalAmount:rows.reduce((sum,row)=>sum+row.subtotal,0)};
}
function orderRow(p, quantity){return {product:p.id,productName:p.name,price:p.price,quantity,subtotal:p.price*quantity};}
let demo = {
  products:seedProducts.map(p=>({...p})),
  customers:seedCustomers.map(c=>({...c})),
  suppliers:seedSuppliers.map(s=>({...s})),
  orders:[
    makeOrder("BK-1003",seedCustomers[0],[orderRow(seedProducts[0],1),orderRow(seedProducts[1],3)],"Pending","online","2026-12-21T10:30:00+05:00"),
    makeOrder("BK-1002",seedCustomers[1],[orderRow(seedProducts[3],6),orderRow(seedProducts[4],4)],"Confirmed","manual","2026-12-21T09:15:00+05:00"),
    makeOrder("BK-1001",seedCustomers[2],[orderRow(seedProducts[2],2)],"Delivered","manual","2026-12-20T16:20:00+05:00"),
  ]
};
const clone = value => JSON.parse(JSON.stringify(value));
function demoRequest(api,path,options){
  if(api===SUPPLIER_API){
    const method=options.method||"GET";
    const rows=demo.suppliers;
    if(method==="GET") return clone(rows);
    const body=options.body?JSON.parse(options.body):{};
    const id=decodeURIComponent(path.split("/")[1]||"");
    if(method==="POST"){
      const item={...body,id:"S-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,6)};
      demo.suppliers=[item,...rows];
      return clone(item);
    }
    const current=rows.find(x=>x.id===id);
    if(!current) throw new Error("Supplier not found.");
    if(method==="DELETE"){demo.suppliers=rows.filter(x=>x.id!==id);return null;}
    if(method==="PUT"){const updated={...current,...body};demo.suppliers=rows.map(x=>x.id===id?updated:x);return clone(updated);}
    throw new Error("Unsupported supplier operation.");
  }
  const collection = api===PRODUCT_API?"products":api===CUSTOMER_API?"customers":"orders";
  const method=options.method||"GET";
  const rows=demo[collection];
  if(method==="GET") return clone(rows);
  const body=options.body?JSON.parse(options.body):{};
  const id=decodeURIComponent(path.split("/")[1]||"");
  const newId=prefix=>prefix+"-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,6);
  if(collection==="orders" && path==="/manual" && method==="POST"){
    const customer=demo.customers.find(c=>c.id===body.customerId);
    if(!customer) throw new Error("Customer not found.");
    const totals={};
    for(const row of body.items) {
      if(!Number.isInteger(row.quantity)||row.quantity<1) throw new Error("Invalid quantity.");
      totals[row.product]=(totals[row.product]||0)+row.quantity;
    }
    for(const [pid,qty] of Object.entries(totals)){
      const p=demo.products.find(x=>x.id===pid);
      if(!p||qty>p.quantity) throw new Error("Insufficient bakery stock.");
    }
    const items=body.items.map(row=>orderRow(demo.products.find(p=>p.id===row.product),row.quantity));
    const order=makeOrder(newId("BK"),customer,items,"Pending","manual",new Date().toISOString());
    demo.products=demo.products.map(p=>({...p,quantity:p.quantity-(totals[p.id]||0)}));
    demo.orders=[order,...demo.orders];
    return clone(order);
  }
  if(collection==="orders" && method==="PATCH"){
    const current=rows.find(x=>x.id===id);
    if(!current||current.status==="Cancelled"||current.status==="Delivered") throw new Error("This order can no longer be updated.");
    if(body.status==="Cancelled"){
      demo.products=demo.products.map(p=>({...p,quantity:p.quantity+current.items.filter(i=>i.product===p.id).reduce((sum,i)=>sum+i.quantity,0)}));
    }
    const updated={...current,status:body.status};
    demo.orders=rows.map(x=>x.id===id?updated:x);
    return clone(updated);
  }
  if(method==="POST"){
    const item={...body,id:newId(collection==="products"?"B":"C")};
    demo[collection]=[...rows,item];
    return clone(item);
  }
  const current=rows.find(x=>x.id===id);
  if(!current) throw new Error("Record not found.");
  if(method==="DELETE"){demo[collection]=rows.filter(x=>x.id!==id);return null;}
  if(method==="PUT"){const updated={...current,...body};demo[collection]=rows.map(x=>x.id===id?updated:x);return clone(updated);}
  throw new Error("Unsupported demo operation.");
}

// Persist demo records together, so customer and supplier changes survive
// reloads without resetting order history or stock to demo seed values.
const DEMO_STORAGE_KEY = "bakeryflow.demo.v1";

function persistentDemoRequest(api, path, options) {
  if (typeof window === "undefined") {
    throw new Error("Demo records are only available in the browser.");
  }

  let storage;
  try {
    storage = window.localStorage;
    const saved = storage.getItem(DEMO_STORAGE_KEY);
    if (saved !== null) {
      const stored = JSON.parse(saved);
      if (!stored || !["products","customers","suppliers","orders"].every(key =>
        Array.isArray(stored[key])
      )) {
        throw new Error("Invalid saved workspace.");
      }
      demo = stored;
    }
  } catch (error) {
    throw new Error("Could not open saved demo records. Enable browser storage and retry.");
  }

  const before = clone(demo);
  const result = demoRequest(api, path, options);

  if ((options.method || "GET").toUpperCase() !== "GET") {
    try {
      storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demo));
    } catch (error) {
      demo = before;
      throw new Error("Could not save this change in browser storage. Free storage or enable live API mode.");
    }
  }

  return result;
}

// Inline SVG icons: no icon package, external images or additional CSS required.
const ICON_PATHS={
  dashboard:["M3 3h8v8H3zM13 3h8v5h-8zM3 13h8v8H3zM13 10h8v11h-8z"],
  box:["M12 3 3 7.5 12 12l9-4.5L12 3ZM3 7.5v9L12 21l9-4.5v-9M12 12v9M7.5 5.2l9 4.5"],
  users:["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.9M16 3.2a4 4 0 0 1 0 7.6"],
  user:["M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2M12 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"],
  receipt:["M5 3h14v19l-3-2-4 2-4-2-3 2V3ZM9 7h6M9 11h6M9 15h4"],
  wallet:["M19 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8H3M16 14h2"],
  warning:["M12 3 2.5 20h19L12 3ZM12 9v4M12 16h.01"],
  check:["m5 12 4 4L19 6"],
  plus:["M12 5v14M5 12h14"],
  close:["m6 6 12 12M18 6 6 18"],
  menu:["M4 6h16M4 12h16M4 18h16"],
  refresh:["M20 7v5h-5M4 17v-5h5M5 8a8 8 0 0 1 13-3l2 3M19 16a8 8 0 0 1-13 3l-2-3"],
  arrow:["M4 12h15m-6-6 6 6-6 6"],
  chevron:["m9 18 6-6-6-6"],
  down:["m6 9 6 6 6-6"],
  search:["M16 16l5 5M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z"],
  download:["M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"],
  edit:["m15 5 4 4M4 20l5-1L21 7l-4-4L5 15l-1 5Z"],
  trash:["M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7M14 10v7"],
  clock:["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2"],
  truck:["M2 4h13v12H2zM15 8h4l3 4v4h-7M5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"],
  globe:["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM2 12h20M12 2c5 5 5 15 0 20M12 2c-5 5-5 15 0 20"],
  phone:["M6 3 3 5c0 8 8 16 16 16l2-3-5-4-3 3a15 15 0 0 1-6-6l3-3-4-5Z"],
  mail:["M3 5h18v14H3zM3 6l9 7 9-7"],
  pin:["M12 22s7-8 7-13a7 7 0 0 0-14 0c0 5 7 13 7 13ZM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"],
  cake:["M3 13h18v8H3zM3 17c2 0 2-2 4-2s3 2 5 2 3-2 5-2 2 2 4 2M6 13V9h12v4M12 9V5M12 2c2 2 2 3 0 4-2-1-2-2 0-4Z"],
  bread:["M3 11c-2-5 3-8 9-8s11 3 9 8l-2 2v7H5v-7l-2-2ZM8 8l2-2M12 8l2-2M16 8l2-2"],
  croissant:["M3 10c-2 5 1 10 5 10l2-5L12 17l2-2 2 5c4 0 7-5 5-10l-4-5-5-2-5 2-4 5ZM3 10l7 5M21 10l-7 5M7 5l5 12M17 5l-5 12"],
  cupcake:["M5 12h14l-2 9H7l-2-9ZM5 12C1 8 7 6 9 7c-1-4 6-5 7 0 4-1 6 4 3 5M12 3V1"],
  cookie:["M20 11A9 9 0 1 1 11 3c0 5 4 8 9 8ZM7 10h.01M12 15h.01M7 16h.01M15 18h.01"],
  doughnut:["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 7l2 1M17 7l-1 2M17 17l2-1M7 17l1-2"],
  chart:["M3 3v18h18M7 16v-5M12 16V6M17 16V9"],
  shield:["M12 2 3 6v6c0 5 4 8 9 10 5-2 9-5 9-10V6l-9-4Zm-4 10 3 3 5-6"],
};
function Icon({name,className="size-5",strokeWidth=1.8}){
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{(ICON_PATHS[name]||ICON_PATHS.box).map((d,i)=><path key={i} d={d}/>)}</svg>;
}
const categoryIcons={Cakes:"cake",Pastries:"croissant",Breads:"bread",Cupcakes:"cupcake",Cookies:"cookie",Doughnuts:"doughnut",Muffins:"cupcake"};
function ProductIcon({category,name=""}){
  const inferred=Object.keys(categoryIcons).find(c=>name.toLowerCase().includes(c.toLowerCase().replace(/s$/,"")));
  const type=categoryIcons[category]||categoryIcons[inferred]||"bread";
  const tones={cake:"bg-rose-100 text-rose-800",croissant:"bg-amber-100 text-amber-900",bread:"bg-blue-100 text-blue-900",cupcake:"bg-violet-100 text-violet-800",cookie:"bg-orange-100 text-orange-900",doughnut:"bg-fuchsia-100 text-fuchsia-800"};
  return <span className={"grid size-11 shrink-0 place-items-center rounded-xl "+tones[type]}><Icon name={type} className="size-6"/></span>;
}
const navItems=[
  {id:"dashboard",label:"Overview",icon:"dashboard"},
  {id:"products",label:"Bakery inventory",icon:"box"},
  {id:"customers",label:"Customers",icon:"users"},
  {id:"suppliers",label:"Supplier Management",icon:"truck"},
  {id:"orders",label:"Orders",icon:"receipt"},
];
function StatCard({label,value,detail,icon,tone="blue"}){
  const tones={blue:["bg-[#123a80] text-white","bg-blue-50 text-blue-900","bg-[#123a80]"],gold:["bg-[#a15b09] text-white","bg-amber-50 text-amber-900","bg-[#a15b09]"],green:["bg-[#08764c] text-white","bg-emerald-50 text-emerald-900","bg-[#08764c]"],rose:["bg-[#b21e3d] text-white","bg-rose-50 text-rose-900","bg-[#b21e3d]"]};
  const [iconTone,detailTone,accent]=tones[tone]||tones.blue;
  return <article className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#dce5f1] bg-white p-4 shadow-[0_8px_28px_#1024440b] motion-safe:transition-all motion-safe:hover:-translate-y-1 hover:shadow-xl sm:p-5">
    <span className={"absolute inset-x-0 top-0 h-1 "+accent}/>
    <div className="mb-4 flex items-center justify-between gap-2"><span className="text-sm font-semibold leading-snug text-slate-600">{label}</span><span className={"grid size-11 shrink-0 place-items-center rounded-xl shadow-sm "+iconTone}><Icon name={icon} className="size-5"/></span></div>
    <p className="break-words text-2xl font-black tracking-tight text-[#081b36] sm:text-3xl">{value}</p>
    <p className={"mt-3 inline-flex max-w-full rounded-md px-2 py-1 text-xs font-medium "+detailTone}>{detail}</p>
  </article>;
}
const orderVisuals={
  Pending:{edge:"border-[#c98716]",chip:"bg-[#f5bd63] text-[#422300]",bar:"bg-[#c98716]",icon:"clock"},
  Confirmed:{edge:"border-[#174db1]",chip:"bg-[#174db1] text-white",bar:"bg-[#174db1]",icon:"receipt"},
  Shipped:{edge:"border-[#6d28d9]",chip:"bg-[#6d28d9] text-white",bar:"bg-[#6d28d9]",icon:"truck"},
  Delivered:{edge:"border-[#08764c]",chip:"bg-[#08764c] text-white",bar:"bg-[#08764c]",icon:"check"},
  Cancelled:{edge:"border-[#b21e3d]",chip:"bg-[#b21e3d] text-white",bar:"bg-[#b21e3d]",icon:"close"},
};
function OrderCard({order,products,updating,onStatus}){
  const items=order.items||[];
  const owner=order.customerName||order.customer?.name||"Unknown customer";
  const visual=orderVisuals[order.status]||{edge:"border-slate-400",chip:"bg-slate-600 text-white",icon:"receipt"};
  const units=items.reduce((sum,item)=>sum+(Number(item.quantity)||0),0);
  const isFinal=["Delivered","Cancelled"].includes(order.status);
  const contact=[["phone",order.phone||order.customer?.phone],["mail",order.email||order.customer?.email],["pin",[order.address||order.customer?.address,order.city||order.customer?.city].filter(Boolean).join(", ")]];
  const steps=["Pending","Confirmed","Shipped","Delivered"];
  const stage=steps.indexOf(order.status);
  return <article className={"overflow-hidden rounded-2xl border-2 bg-white shadow-[0_8px_28px_#081b3614] motion-safe:transition-shadow hover:shadow-xl "+visual.edge}>
    <div className="flex flex-wrap items-center justify-between gap-4 bg-[#081b36] px-4 py-4 text-white sm:px-6 sm:py-5">
      <div className="flex min-w-0 items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-xl border border-[#405b83] bg-[#123a80]"><Icon name="user" className="size-6"/></span><div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">Order owner</p><h3 className="break-words text-xl font-black tracking-tight sm:text-2xl">{owner}</h3><p className="mt-1 break-all text-xs text-blue-100">#{order.id} · {order.createdAt?new Date(order.createdAt).toLocaleString("en-PK",{dateStyle:"medium",timeStyle:"short"}):"Date unavailable"}</p></div></div>
      <div className="flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold"><Icon name={order.source==="online"?"globe":"receipt"} className="size-4"/>{order.source==="online"?"Online":"Manual"}</span><span className={"inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold "+visual.chip}><Icon name={visual.icon} className="size-4"/>{order.status}</span></div>
    </div>
    <div className="grid gap-0 xl:grid-cols-[minmax(0,1fr)_250px]">
      <div className="min-w-0 p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h4 className="flex items-center gap-2 text-lg font-extrabold text-[#081b36]"><Icon name="box" className="size-5 text-[#123a80]"/> Ordered products</h4><span className="rounded-lg bg-[#e8effc] px-3 py-1.5 text-xs font-bold text-[#123a80]">{items.length} products · {units} units</span></div>
        <div className="overflow-hidden rounded-xl border border-[#dce5f1]">
          <div className="hidden grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)_72px_minmax(0,1fr)] items-center gap-3 bg-[#123a80] px-4 py-3 text-xs font-bold uppercase tracking-wide text-white sm:grid"><span>Product</span><span>Unit price</span><span className="text-center">Qty</span><span className="text-right">Subtotal</span></div>
          {items.length===0&&<p className="p-5 text-sm text-slate-600">No products recorded.</p>}
          {items.map((item,index)=>{
            const product=products.find(p=>p.id===item.product||p.id===item.productId||p.name===item.productName);
            const name=item.productName||product?.name||"Unnamed product";
            const price=Number(item.price??product?.price??0);
            const qty=Number(item.quantity)||0;
            const subtotal=Number(item.subtotal??price*qty);
            return <div key={item.id||index} className="grid grid-cols-3 items-center gap-3 border-b border-[#dce5f1] px-3 py-4 last:border-0 odd:bg-[#f4f7fc] sm:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)_72px_minmax(0,1fr)] sm:px-4 motion-safe:transition-colors hover:bg-blue-50">
              <div className="col-span-3 flex min-w-0 items-center gap-2.5 sm:col-span-1"><ProductIcon category={product?.category} name={name}/><div className="min-w-0"><p className="break-words text-sm font-extrabold leading-snug text-[#081b36] sm:text-base">{name}</p>{product?.category&&<p className="mt-1 text-xs text-slate-500">{product.category}</p>}</div></div>
              <div className="min-w-0"><p className="mb-1 text-[10px] font-bold uppercase text-slate-500 sm:hidden">Unit price</p><p className="break-words text-sm font-semibold text-slate-700">{currency.format(price)}</p></div>
              <div className="min-w-0 sm:text-center"><p className="mb-1 text-[10px] font-bold uppercase text-slate-500 sm:hidden">Quantity</p><span className="inline-flex min-w-10 justify-center rounded-lg bg-[#081b36] px-2.5 py-2 text-base font-black tabular-nums text-white">{qty}</span></div>
              <div className="min-w-0 text-right"><p className="mb-1 text-[10px] font-bold uppercase text-slate-500 sm:hidden">Subtotal</p><p className="break-words text-sm font-extrabold tabular-nums text-[#123a80]">{currency.format(subtotal)}</p></div>
            </div>;
          })}
        </div>
        <details className="group mt-4 rounded-xl border border-[#dce5f1] bg-[#f4f7fc]"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-bold text-[#102444]"><span className="flex items-center gap-2"><Icon name="user" className="size-4"/> Customer contact & delivery</span><Icon name="down" className="size-4 transition-transform group-open:rotate-180"/></summary><div className="grid gap-3 border-t border-[#dce5f1] px-4 py-4 sm:grid-cols-2">{contact.map(([icon,value])=><div key={icon} className="flex min-w-0 items-start gap-2 text-sm text-slate-700"><Icon name={icon} className="mt-0.5 size-4 shrink-0 text-[#123a80]"/><span className="break-all">{value||"Not provided"}</span></div>)}</div></details>
      </div>
      <div className="flex flex-col justify-between gap-4 border-t border-[#dce5f1] bg-[#f4f7fc] p-4 sm:p-6 xl:border-l xl:border-t-0">
        <div><h4 className="flex items-center gap-2 text-sm font-extrabold text-[#081b36]"><Icon name="wallet" className="size-5 text-[#123a80]"/> Order summary</h4><div className="mt-4 space-y-2 text-sm"><div className="flex justify-between gap-2 text-slate-600"><span>Products</span><span className="font-bold text-[#081b36]">{items.length}</span></div><div className="flex justify-between gap-2 text-slate-600"><span>Total units</span><span className="font-bold text-[#081b36]">{units}</span></div><div className="flex flex-wrap justify-between gap-2 text-slate-600"><span>Payment</span><span className={"rounded-md px-2 py-1 text-xs font-bold "+(String(order.paymentStatus).toLowerCase()==="paid"?"bg-emerald-100 text-emerald-900":"bg-amber-100 text-amber-900")}>{order.paymentStatus||"Unpaid"}</span></div></div></div>
        <div className="rounded-xl bg-[#081b36] p-4 text-white shadow-md"><p className="text-xs font-semibold text-blue-200">Total amount</p><p className="mt-2 break-words text-2xl font-black tracking-tight text-[#f5bd63]">{currency.format(order.totalAmount||0)}</p></div>
      </div>
    </div>
    <div className="border-t border-[#dce5f1] bg-white px-4 py-4 sm:px-6">
      {stage>=0&&<div className="mb-4 grid grid-cols-4 gap-2" aria-label="Order progress">{steps.map((step,i)=><div key={step} className="min-w-0"><div className={"mb-2 h-1.5 rounded-full "+(i<=stage?"bg-[#123a80]":"bg-slate-200")}/><span className={"text-[10px] font-semibold sm:text-xs "+(i<=stage?"text-[#123a80]":"text-slate-500")}>{step}</span></div>)}</div>}
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-semibold text-[#102444]"><Icon name={isFinal?visual.icon:"clock"} className="size-5"/>{isFinal?"Order "+order.status.toLowerCase():"Update order status"}</div>{!isFinal&&<div className="flex w-full flex-wrap items-center gap-2 sm:w-auto"><select aria-label={"Update status for order "+order.id} value={order.status} disabled={updating!==null} onChange={e=>onStatus(order.id,e.target.value)} className={inputClass+" sm:w-40"}>{Object.keys(orderVisuals).map(status=><option key={status}>{status}</option>)}</select><button type="button" disabled={updating!==null} onClick={()=>onStatus(order.id,"Delivered")} className={buttonClass+" inline-flex flex-1 items-center justify-center gap-2 bg-[#08764c] text-white shadow-md hover:bg-[#065d3d] sm:flex-none"}><Icon name="check" className="size-5"/>{updating===order.id?"Updating...":"Complete order"}</button></div>}</div>
    </div>
  </article>;
}
function FormDialog({children,onCancel}){
  const ref=useRef(null);
  useEffect(()=>{if(ref.current&&!ref.current.open)ref.current.showModal();},[]);
  return <dialog ref={ref} onCancel={onCancel} aria-label="Manage record" className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-slate-950/50">{children}</dialog>;
}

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

const EMPTY_SUPPLIER = {
  name: "", contactPerson: "", phone: "", email: "", city: "",
  address: "", materials: "", paymentTerms: "", status: "Active", notes: "",
};
const supplierFields = [
  { key:"name", label:"Supplier / company name", required:true, maxLength:120 },
  { key:"contactPerson", label:"Contact person", maxLength:100 },
  { key:"phone", label:"Phone number", required:true, type:"tel", maxLength:30 },
  { key:"email", label:"Email address", type:"email", maxLength:160 },
  { key:"city", label:"City", maxLength:100 },
  { key:"paymentTerms", label:"Payment terms", maxLength:120 },
  { key:"materials", label:"Supplied products / ingredients", required:true, maxLength:500, wide:true },
  { key:"address", label:"Address", maxLength:300, wide:true },
  { key:"notes", label:"Notes", maxLength:1000, wide:true, multiline:true },
];
const supplierStatusClass = {
  Active:"bg-[#e8f7ef] text-[#096842]",
  Inactive:"bg-slate-100 text-slate-600",
};

const createEmptyManualOrder = () => ({
  customerId: "",
  items: [{ rowId: "initial", productId: "", quantity: "1" }],
});

const currency = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 2,
});

const inputClass =
  "w-full rounded-xl border border-[#d3dfee] bg-[#f8fafc] px-3 py-2.5 text-sm text-[#142a49] placeholder:text-[#50647e] outline-none focus:border-[#123a80] focus:ring-2 focus:ring-[#123a80]/25";

const buttonClass =
  "rounded-xl px-4 py-2.5 text-sm font-semibold motion-safe:transition-all motion-safe:duration-200 motion-safe:hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123a80] disabled:cursor-not-allowed disabled:opacity-50";

function stockStatus(quantity) {
  if (quantity === 0) return "Out of stock";
  if (quantity <= 8) return "Low stock";
  return "In stock";
}

const statusStyles = {
  "In stock": "bg-[#e8f7ef] text-[#096842]",
  "Low stock": "bg-[#fff5df] text-[#9c5100]",
  "Out of stock": "bg-[#fff0f1] text-[#b21e3d]",
};

const orderStatusStyles = {
  Pending: "bg-[#fff5df] text-[#9c5100]",
  Confirmed: "bg-[#e9f0fc] text-[#1949a0]",
  Shipped: "bg-[#f8eedb] text-[#975300]",
  Delivered: "bg-[#e8f7ef] text-[#096842]",
  Cancelled: "bg-[#fff0f1] text-[#b21e3d]",
};

async function request(api, path = "", options = {}) {
  if (!USE_LIVE_API) return persistentDemoRequest(api, path, options);
  const response = await fetch(`${api}${path}`, {
    cache: "no-store",
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${accessToken}` },
  });
  if (response.status === 401) window.dispatchEvent(new Event("inventory-session-expired"));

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

function SuccessDialog({ success, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="action-success-title"
      aria-describedby="action-success-description"
      onClose={onClose}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-[#14905a] bg-[#ffffff] p-6 text-center text-[#102444] shadow-2xl backdrop:bg-slate-950/50 sm:p-8"
    >
      <div className="mx-auto grid size-20 place-items-center rounded-full border border-[#14905a] bg-[#e8f7ef] text-5xl text-[#096842] motion-safe:animate-bounce" aria-hidden="true">
        <Icon name="check" className="size-12" strokeWidth={3}/>
      </div>
      <h2 id="action-success-title" className="mt-5 text-2xl font-bold">
        {success.title || "Order Complete Successfully"}
      </h2>
      <p id="action-success-description" className="mt-3 text-sm text-[#556780]">
        {success.message}
      </p>
      {success.id && (
        <p className="mt-4 break-all rounded-xl border border-[#dce5f1] bg-[#f8fafc] p-3 text-xs text-[#975300]">
          Order ID: {success.id}
        </p>
      )}
      <button
        type="button"
        autoFocus
        onClick={() => dialogRef.current?.close()}
        className={`${buttonClass} mt-6 w-full bg-[#08764c] text-white hover:bg-[#065d3d]`}
      >
        Done
      </button>
    </dialog>
  );
}

export default function Page() {
  const [ready,setReady]=useState(false);
  const [token,setToken]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  function logout(){ accessToken=""; sessionStorage.removeItem("bakery-token"); setToken(""); setPassword(""); }
  useEffect(()=>{
    const saved=sessionStorage.getItem("bakery-token")||"";
    accessToken=saved; setToken(saved); setReady(true);
    window.addEventListener("inventory-session-expired",logout);
    return ()=>window.removeEventListener("inventory-session-expired",logout);
  },[]);
async function login(e) {
  e.preventDefault();
  setBusy(true);
  setError("");

  try {
    const response = await fetch(`${AUTH_API}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
      }),
    });

    const contentType =
      response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
      throw new Error(
        `Invalid API response. HTTP ${response.status}. Check ${AUTH_API}/login`
      );
    }

    const data = await response.json();

    if (!response.ok || !data.token) {
      throw new Error(
        data.error || data.message || "Login failed."
      );
    }

    sessionStorage.setItem("bakery-token", data.token);
    accessToken = data.token;
    setToken(data.token);
    setPassword("");

  } catch (error) {
    setError(error.message);
  } finally {
    setBusy(false);
  }
}
  if(!ready) return <div className="p-8">Loading...</div>;
  if(token) return <InventoryPage onLogout={logout}/>;
  return <main className="grid min-h-screen place-items-center bg-[#081b36] p-5"><form onSubmit={login} className="w-full max-w-md space-y-5 rounded-3xl bg-white p-8 shadow-2xl text-[#102444]"><div className="grid size-14 place-items-center rounded-2xl bg-[#f5bd63]"><Icon name="croissant" className="size-8"/></div><h1 className="text-3xl font-black">BakeryFlow.</h1><p className="text-slate-500">Sign in to your management workspace</p><label className="block text-sm font-bold">Email<input className={inputClass+" mt-2"} type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="block text-sm font-bold">Password<input className={inputClass+" mt-2"} type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}<button disabled={busy} className={buttonClass+" w-full bg-[#123a80] text-white"}>{busy?"Signing in...":"Sign in"}</button></form></main>;
}
function InventoryPage({onLogout}) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [orderFilter, setOrderFilter] = useState("");
  const [showOrderForm,setShowOrderForm]=useState(false);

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

  // SUPPLIERS
  const [suppliers, setSuppliers] = useState([]);
  const [supplierSearch, setSupplierSearch] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const [supplierLoading, setSupplierLoading] = useState(true);
  const [supplierError, setSupplierError] = useState("");
  const [supplierDialog, setSupplierDialog] = useState(null);
  const [supplierForm, setSupplierForm] = useState(EMPTY_SUPPLIER);
  const [supplierFormError, setSupplierFormError] = useState("");
  const [supplierSaving, setSupplierSaving] = useState(false);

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
  const [actionSuccess, setActionSuccess] = useState(null);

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

      setCustomers(data.map(item => ({ ...item, id: item.id || item._id })));
    } catch (error) {
      setCustomerError(error.message);
    } finally {
      setCustomerLoading(false);
    }
  }

  async function loadSuppliers() {
    setSupplierLoading(true);
    setSupplierError("");
    try {
      const data = await request(SUPPLIER_API);
      if (!Array.isArray(data)) throw new Error("Suppliers API must return an array.");
      setSuppliers(data.map(item => ({ ...item, id: item.id || item._id })));
    } catch (error) {
      setSupplierError(error.message);
    } finally {
      setSupplierLoading(false);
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
    loadSuppliers();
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

  const activeSuppliers = suppliers.filter(supplier => supplier.status === "Active").length;
  const filteredSuppliers = suppliers.filter(supplier => {
    const term = supplierSearch.trim().toLowerCase();
    return (!supplierFilter || supplier.status === supplierFilter) &&
      [supplier.name, supplier.contactPerson, supplier.phone, supplier.email, supplier.city,
        supplier.materials, supplier.address, supplier.paymentTerms]
        .filter(Boolean).join(" ").toLowerCase().includes(term);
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

    return searchable.includes(term) && (!orderFilter || order.status === orderFilter);
  });

  // PRODUCT DIALOG
  function openProductDialog(type, product = null, orderIndex = null) {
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
    setProductDialog({ type, product, orderIndex });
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

        if (productDialog.type === "create") {
          if (productDialog.orderIndex !== null && Number(product.quantity) > 0) {
            updateManualOrderItem(productDialog.orderIndex, "productId", product.id);
          }
          setActionSuccess({
            title: "Product Added Successfully",
            message: `${fields.name} has been added successfully.`,
          });
        }
      }

      setProductDialog(null);
    } catch (error) {
      setProductFormError(error.message);
    } finally {
      setProductSaving(false);
    }
  }

  // CUSTOMER DIALOG
  function openCustomerDialog(type, customer = null, fromOrder = false) {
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
    setCustomerDialog({ type, customer, fromOrder });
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

        const savedCustomer = await request(CUSTOMER_API, path, {
          method: id ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fields),
        });
        const customer = { ...savedCustomer, id: savedCustomer?.id || savedCustomer?._id };
        if (!customer.id) throw new Error("The API did not return a customer ID. Refresh the list before retrying.");

        setCustomers((items) =>
          id
            ? items.map((item) => item.id === id ? customer : item)
            : [...items, customer]
        );

        if (customerDialog.type === "create") {
          if (customerDialog.fromOrder) {
            setManualOrder(prev => ({ ...prev, customerId: customer.id }));
            setManualOrderError("");
            setManualOrderSuccess("");
          }
          setActionSuccess({
            title: "Customer Added Successfully",
            message: `${fields.name} has been added successfully.`,
          });
        }
      }

      setCustomerDialog(null);
    } catch (error) {
      setCustomerFormError(error.message);
    } finally {
      setCustomerSaving(false);
    }
  }

  function openSupplierDialog(type, supplier = null) {
    setSupplierForm(supplier
      ? Object.fromEntries(Object.keys(EMPTY_SUPPLIER).map(key => [key, supplier[key] ?? EMPTY_SUPPLIER[key]]))
      : { ...EMPTY_SUPPLIER });
    setSupplierFormError("");
    setSupplierDialog({ type, supplier });
  }

  async function saveSupplier(event) {
    event.preventDefault();
    if (supplierSaving || !supplierDialog) return;
    const id = supplierDialog.supplier?.id;
    const path = id ? `/${encodeURIComponent(id)}` : "";
    const type = supplierDialog.type;
    setSupplierSaving(true);
    setSupplierFormError("");
    try {
      if (type === "delete") {
        await request(SUPPLIER_API, path, { method:"DELETE" });
        setSuppliers(items => items.filter(item => item.id !== id));
        setActionSuccess({
          title:"Supplier Deleted Successfully",
          message:`${supplierDialog.supplier.name} has been removed from the directory.`,
        });
      } else {
        const fields = Object.fromEntries(Object.keys(EMPTY_SUPPLIER)
          .map(key => [key, String(supplierForm[key] ?? "").trim()]));
        if (!fields.name || !fields.phone || !fields.materials) {
          throw new Error("Company name, phone, and supplied products are required.");
        }
        if (!/^\+?[0-9 ()-]{7,29}$/.test(fields.phone) || fields.phone.replace(/\D/g, "").length < 7) throw new Error("Enter a valid phone number.");
        if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) throw new Error("Enter a valid email address.");
        const data = await request(SUPPLIER_API, path, {
          method:id ? "PUT" : "POST",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify(fields),
        });
        const supplier = {...data, id:data.id || data._id};
        if (!supplier.id) throw new Error("The API did not return a supplier ID. Refresh the list before retrying.");
        setSuppliers(items => id ? items.map(item => item.id === id ? supplier : item) : [supplier,...items]);
        setActionSuccess({
          title:id ? "Supplier Updated Successfully" : "Supplier Added Successfully",
          message:`${fields.name} has been saved successfully.`,
        });
      }
      setSupplierDialog(null);
    } catch (error) {
      setSupplierFormError(error.message);
    } finally {
      setSupplierSaving(false);
    }
  }

  // UNLIMITED MULTIPLE PRODUCT ORDER HELPERS
  function addManualOrderItem() {
    const rowId = crypto.randomUUID();
    requestAnimationFrame(()=>document.getElementById("order-product-rows")?.scrollTo({top:0}));
    setManualOrder((prev) => ({
      ...prev,
      items: [
        { rowId, productId: "", quantity: "1" },
        ...prev.items,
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
      setOrderFilter(""); setOrderSearch(""); setShowOrderForm(false);

      setManualOrderSuccess(
        `Order created successfully! Order ID: ${result.id}`
      );
      setActionSuccess({
        id: result.id,
        title: "Order Created Successfully",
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
        setActionSuccess({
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

  function navigate(tab) {
    setActiveTab(tab);
    setMenuOpen(false);
    window.scrollTo({top:0,behavior:"auto"});
  }
  const activeLabel=navItems.find(item=>item.id===activeTab)?.label;
  const lowItems=products.filter(p=>p.quantity<=8).sort((a,b)=>a.quantity-b.quantity);
  const recentOrders=[...orders].sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0)).slice(0,4);
  const refreshing=productLoading||customerLoading||supplierLoading||orderLoading;
  const inventoryValue=products.reduce((sum,p)=>sum+p.price*p.quantity,0);

  return (
    <div className="min-h-screen bg-[#f4f7fc] font-sans text-[#102444]" style={{colorScheme:"light"}}>
      {menuOpen && <button aria-label="Close navigation" onClick={()=>setMenuOpen(false)} className="fixed inset-0 z-40 bg-slate-950/45 lg:hidden"/>}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#183557] bg-[#081b36] p-5 text-white shadow-xl motion-safe:transition-transform motion-safe:duration-300 lg:translate-x-0 ${menuOpen?"translate-x-0":"-translate-x-full"}`}>
        <div className="flex items-center gap-3 px-2 pb-8 pt-3">
          <div className="grid size-12 place-items-center rounded-2xl bg-[#f5bd63] text-2xl text-[#081b36] shadow-lg" aria-hidden="true"><Icon name="croissant" className="size-8" strokeWidth={1.7}/></div>
          <div><div className="text-xl font-bold tracking-tight">BakeryFlow<span className="text-[#f5bd63]">.</span></div><p className="text-[11px] text-slate-300">Bakery management</p></div>
          <button onClick={()=>setMenuOpen(false)} className="ml-auto text-xl lg:hidden" aria-label="Close menu"><Icon name="close"/></button>
        </div>
        <nav aria-label="Main navigation" className="space-y-1">
          <p className="px-3 pb-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400">Workspace</p>
          {navItems.map(item=><button key={item.id} aria-current={activeTab===item.id?"page":undefined} onClick={()=>navigate(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3.5 text-left text-sm font-semibold motion-safe:transition-all ${activeTab===item.id?"bg-[#174db1] text-white shadow-[0_5px_18px_#00000045] ring-1 ring-blue-400/40":"text-slate-200 hover:bg-white/10 hover:text-white"}`}><Icon name={item.icon} className="size-5 shrink-0"/>{item.label}{item.id==="orders"&&orders.length>0&&<span className="ml-auto rounded-md bg-white/20 px-2 py-0.5 text-xs">{orders.length}</span>}</button>)}
        </nav>
        <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold"><span className="size-2 rounded-full bg-emerald-400"/> {USE_LIVE_API?"Live API mode":"Demo workspace"}</div>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">{USE_LIVE_API?"Uses your configured API routes.":"Sample bakery data. Changes are saved in this browser."}</p>
        </div>
        <button onClick={onLogout} className="mt-3 rounded-xl border border-white/20 p-2 text-sm font-semibold hover:bg-white/10">Logout</button>
        <div className="mt-5 flex items-center gap-3 border-t border-white/10 pt-5"><span className="grid size-10 place-items-center rounded-full bg-[#18385e] text-sm font-semibold">BA</span><div><p className="text-sm font-semibold">Bakery Admin</p><p className="text-xs text-slate-400">Management workspace</p></div></div>
      </aside>
      <div className="min-w-0 lg:ml-64">
        <header className="sticky top-0 z-30 flex min-h-[72px] items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 shadow-sm backdrop-blur sm:px-8">
          <div className="flex items-center gap-3"><button aria-label="Open navigation" aria-expanded={menuOpen} onClick={()=>setMenuOpen(true)} className="rounded-lg border border-slate-200 p-2 text-xl lg:hidden"><Icon name="menu"/></button><div className="text-sm font-semibold text-slate-500"><span className="hidden sm:inline">Workspace / </span><span className="text-[#123a80]">{activeLabel}</span></div></div>
          <div className="flex items-center gap-2"><button aria-label="Refresh data" disabled={refreshing} onClick={()=>Promise.all([loadProducts(),loadCustomers(),loadSuppliers(),loadOrders()])} className={buttonClass+" border border-slate-200 bg-white text-[#123a80] hover:bg-slate-50"}><Icon name="refresh" className={refreshing?"inline-block size-5 motion-safe:animate-spin":"inline-block size-5"}/> <span className="hidden sm:inline">Refresh</span></button><button onClick={()=>{setShowOrderForm(true);navigate("orders");window.requestAnimationFrame(()=>document.getElementById("create-bakery-order")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"}));}} className={buttonClass+" bg-[#123a80] text-white hover:bg-[#174db1]"}><Icon name="plus" className="mr-1 inline-block size-5"/> New order</button></div>
        </header>
        <main className="mx-auto max-w-[1680px] space-y-6 px-4 py-6 sm:px-8 sm:py-8">
          {activeTab==="dashboard"&&<>
            <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#081b36] via-[#0e2d62] to-[#174db1] p-5 text-white shadow-[0_12px_34px_#081b3629] sm:p-8">
              <div className="pointer-events-none absolute inset-0 -z-10 opacity-20" style={{backgroundImage:"radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)",backgroundSize:"22px 22px"}}/>
              <div className="grid items-center gap-6 lg:grid-cols-[1.2fr_1fr]">
                <div><h1 className="text-3xl font-black tracking-tight sm:text-4xl">Bakery dashboard</h1><p className="mt-3 max-w-md text-sm leading-relaxed text-blue-100">Manage fresh stock, customer orders and daily bakery operations.</p><div className="mt-6 flex flex-wrap gap-3"><button onClick={()=>navigate("products")} className={buttonClass+" inline-flex items-center gap-2 bg-[#f5bd63] text-[#081b36] hover:bg-[#ffd697]"}><Icon name="box"/> Inventory <Icon name="arrow" className="size-4"/></button><button onClick={()=>{setShowOrderForm(true);navigate("orders");}} className={buttonClass+" inline-flex items-center gap-2 border border-white/30 bg-white/10 text-white hover:bg-white/20"}><Icon name="plus"/> Create order</button></div></div>
                <div className="rounded-2xl border border-white/20 bg-[#081b36]/65 p-5 backdrop-blur-sm"><div className="flex items-center justify-between gap-2"><p className="flex items-center gap-2 text-sm font-bold text-blue-100"><Icon name="chart"/> Order overview</p><span className="text-xs font-medium text-blue-200">All time</span></div><p className="mt-4 text-xs text-blue-200">Order value · excluding cancelled</p><p className="mt-1 break-words text-3xl font-black tracking-tight text-[#f5bd63]">{orderLoading||orderError?"—":currency.format(totalSales)}</p><div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/15 pt-4"><div className="rounded-xl bg-white/10 p-3"><p className="text-xs text-blue-100">Pending</p><p className="mt-1 text-xl font-bold">{orderLoading||orderError?"—":pendingOrders}</p></div><div className="rounded-xl bg-white/10 p-3"><p className="text-xs text-blue-100">Delivered</p><p className="mt-1 text-xl font-bold">{orderLoading||orderError?"—":deliveredOrders}</p></div></div></div>
              </div>
            </section>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <StatCard label="Bakery products" value={productLoading||productError?"—":products.length} detail={categories.length+" categories"} icon="box"/>
              <StatCard label="Stock value" value={productLoading||productError?"—":currency.format(inventoryValue)} detail="Current inventory at sale price" icon="wallet" tone="gold"/>
              <StatCard label="Customer orders" value={orderLoading||orderError?"—":orders.length} detail={pendingOrders+" pending"} icon="receipt" tone="green"/>
              <StatCard label="Needs restocking" value={productLoading||productError?"—":lowItems.length} detail="8 or fewer units" icon="warning" tone="rose"/>
            </div>
            {(productError||customerError||orderError)&&<div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">Some data could not be loaded. Use Refresh to try again.</div>}
            <section className="rounded-2xl border border-[#dce5f1] bg-white p-5 shadow-sm sm:p-6"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-lg font-extrabold"><Icon name="receipt" className="size-5 text-[#123a80]"/> Order pipeline</h2><span className="text-xs font-medium text-slate-500">{orders.length} total</span></div><div className="mb-5 flex h-3 overflow-hidden rounded-full bg-slate-100">{Object.entries(orderVisuals).map(([status,style])=>{const count=orders.filter(o=>o.status===status).length;return <div key={status} title={status+": "+count} className={style.bar+" motion-safe:transition-all motion-safe:duration-500"} style={{width:(orders.length?count/orders.length*100:0)+"%"}}/>})}</div><div className="grid grid-cols-2 gap-2 xl:grid-cols-3 2xl:grid-cols-5">{Object.entries(orderVisuals).map(([status,style])=><button key={status} onClick={()=>{setOrderFilter(status);setOrderSearch("");setShowOrderForm(false);navigate("orders");}} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left motion-safe:transition-all hover:-translate-y-0.5 hover:shadow-md"><span className={"grid size-9 shrink-0 place-items-center rounded-lg "+style.chip}><Icon name={style.icon} className="size-4"/></span><span className="min-w-0"><span className="block text-xs font-semibold text-slate-600">{status}</span><span className="block text-lg font-black text-[#081b36]">{orders.filter(o=>o.status===status).length}</span></span></button>)}</div></section>
            <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold">Stock by category</h2><p className="mt-1 text-xs text-slate-500">Available bakery units</p></div><button onClick={()=>navigate("products")} className="text-sm font-semibold text-[#1949a0] hover:underline">View inventory <Icon name="arrow" className="inline size-4"/></button></div>
                {categories.length? <div className="space-y-4">{categories.map(name=>{const count=products.filter(p=>p.category===name).reduce((sum,p)=>sum+Number(p.quantity),0);const max=Math.max(1,...categories.map(c=>products.filter(p=>p.category===c).reduce((sum,p)=>sum+Number(p.quantity),0)));return <div key={name}><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{name}</span><span className="text-slate-500">{count} units</span></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-[#123a80] to-[#3d6fd6] motion-safe:transition-all motion-safe:duration-500" style={{width:(count/max*100)+"%"}}/></div></div>})}</div>:<p className="py-8 text-sm text-slate-500">No category data available.</p>}
              </section>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-bold">Restock alerts</h2><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{lowItems.length} items</span></div>
                {lowItems.length?lowItems.slice(0,6).map(p=><div key={p.id} className="flex items-center gap-3 border-b border-slate-100 py-3 last:border-0"><ProductIcon category={p.category}/><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{p.name}</p><p className="text-xs text-slate-500">{p.quantity} units left</p></div><button onClick={()=>openProductDialog("edit",p)} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-[#123a80] hover:bg-blue-100">Restock</button></div>):<p className="py-8 text-sm text-slate-500">No restock alerts.</p>}
              </section>
            </div>
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between p-5 sm:p-6"><div><h2 className="text-lg font-bold">Recent orders</h2><p className="mt-1 text-xs text-slate-500">Latest customer purchases</p></div><button onClick={()=>navigate("orders")} className="text-sm font-semibold text-[#1949a0] hover:underline">All orders <Icon name="arrow" className="inline size-4"/></button></div>
              <div className="overflow-x-auto"><table className="w-full min-w-[540px] text-left text-sm"><thead className="border-y border-slate-200 bg-slate-50 text-xs text-slate-500"><tr>{["Order ID","Customer","Status","Total"].map(x=><th key={x} className="px-5 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{recentOrders.map(o=><tr key={o.id} className="hover:bg-slate-50"><td className="px-5 py-4 font-medium">#{o.id}</td><td className="px-5 py-4">{o.customerName||o.customer?.name||"Customer"}</td><td className="px-5 py-4"><span className={"rounded-full px-2.5 py-1 text-xs font-semibold "+(orderStatusStyles[o.status]||"bg-slate-100")}>{o.status}</span></td><td className="px-5 py-4 font-semibold">{currency.format(o.totalAmount||0)}</td></tr>)}</tbody></table>{!recentOrders.length&&<p className="p-5 text-sm text-slate-500">No orders yet.</p>}</div>
            </section>
          </>}
        {/* PRODUCTS TAB */}
        {activeTab === "products" && (
          <>
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-6 text-[#123a80] shadow-sm sm:px-8">
              <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Bakery Inventory
              </h1>
              <p className="mt-3 text-sm text-[#50647e]">
                Track bakery products, stock levels and inventory value.
              </p>
              
              </div>
              <button
                className={`${buttonClass} bg-[#123a80] text-[#ffffff] hover:bg-[#174db1]`}
                onClick={() => openProductDialog("create")}
                disabled={productLoading || Boolean(productError)}
              >
                <Icon name="plus" className="mr-1 inline size-4"/> Add Product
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
              ].map(([label,value,detail],index)=><StatCard key={label} label={label} value={productLoading||productError?"—":value} detail={detail} icon={["box","wallet","warning","close"][index]} tone={["blue","gold","gold","rose"][index]}/>)}
            </section>

            <section className="overflow-hidden rounded-2xl border border-[#dce5f1] bg-[#ffffff] shadow-[0_6px_24px_#192d4d08] motion-safe:transition-all motion-safe:duration-200 hover:shadow-md">
              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">Bakery catalog</h2>
                    <p className="text-sm text-[#50647e]">
                      Manage your catalog.
                    </p>
                  </div>
                  <button
                    className={`${buttonClass} border border-[#dce5f1]`}
                    onClick={exportJson}
                    disabled={!filteredProducts.length || productLoading}
                  >
                    <Icon name="download" className="mr-1 inline size-4"/> Export JSON
                  </button>
                </div>

                <div className="grid gap-2 sm:grid-cols-[1fr_180px_160px]">
                  <input
                    className={inputClass}
                    placeholder="Search bakery items..." aria-label="Search bakery inventory"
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
                <p className="border-t border-[#dce5f1] p-6">Loading products...</p>
              ) : productError ? (
                <div className="border-t border-[#dce5f1] p-6">
                  <p className="mb-3 text-[#b21e3d]">{productError}</p>
                  <button
                    className={`${buttonClass} bg-[#123a80] text-[#ffffff] hover:bg-[#174db1]`}
                    onClick={loadProducts}
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredProducts.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="border-y border-[#dce5f1] bg-[#123a80] text-white">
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
                    <tbody className="divide-y divide-[#dce5f1]">
                      {filteredProducts.map((product) => {
                        const state = stockStatus(product.quantity);

                        return (
                          <tr
                            key={product.id}
                            className="hover:bg-[#f4f7fb]"
                          >
                            <td className="px-4 py-3 font-semibold"><div className="flex items-center gap-3"><ProductIcon category={product.category}/><div>{product.name}<p className="mt-1 text-xs font-normal text-slate-500">SKU {product.id}</p></div></div></td>
                            <td className="px-4 py-3">
                              {product.category}
                            </td>
                            <td className="px-4 py-3">
                              {currency.format(product.price)}
                            </td>
                            <td className="px-4 py-3"><span className="font-semibold">{product.quantity}</span><span className="ml-1 text-xs text-slate-500">units</span></td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[state]}`}
                              >
                                {state}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <button
                                className="mr-3 font-semibold text-[#1949a0]"
                                onClick={() =>
                                  openProductDialog("edit", product)
                                }
                              >
                                <Icon name="edit" className="mr-1 inline size-4"/> Edit
                              </button>
                              <button
                                className="font-semibold text-[#b21e3d]"
                                onClick={() =>
                                  openProductDialog("delete", product)
                                }
                              >
                                <Icon name="trash" className="mr-1 inline size-4"/> Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="border-t border-[#dce5f1] p-6">No products found.</p>
              )}

              {!productLoading && !productError && (
                <p className="border-t border-[#dce5f1] px-4 py-3 text-xs text-[#50647e]">
                  Showing {filteredProducts.length} of {products.length} products
                </p>
              )}
            </section>
          </>
        )}

        {/* CUSTOMERS TAB */}
        {activeTab === "customers" && (
          <>
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-6 text-[#123a80] shadow-sm sm:px-8">
              <div>
              
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Customers
              </h1>
              <p className="mt-3 text-sm text-[#50647e]">
                Manage all your customers in one place.
              </p>
              
              </div>
              <button
                className={`${buttonClass} bg-[#123a80] text-[#ffffff] hover:bg-[#174db1]`}
                onClick={() => openCustomerDialog("create")}
                disabled={customerLoading || Boolean(customerError)}
              >
                <Icon name="plus" className="mr-1 inline size-4"/> Add Customer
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
                  className="rounded-2xl border border-[#dce5f1] bg-[#ffffff] p-5 shadow-[0_6px_24px_#192d4d08] motion-safe:transition-all motion-safe:duration-200 hover:shadow-md"
                >
                  <p className="text-sm text-[#50647e]">{label}</p>
                  <p className="mt-2 text-3xl font-bold">
                    {customerLoading || customerError ? "—" : value}
                  </p>
                </div>
              ))}
            </section>

            <section className="overflow-hidden rounded-2xl border border-[#dce5f1] bg-[#ffffff] shadow-[0_6px_24px_#192d4d08] motion-safe:transition-all motion-safe:duration-200 hover:shadow-md">
              <div className="space-y-4 p-4 sm:p-5">
                <h2 className="text-xl font-bold">Customer List</h2>
                <input
                  className={inputClass}
                  placeholder="Search name, phone, email or city..." aria-label="Search customers"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                />
              </div>

              {customerLoading ? (
                <p className="border-t border-[#dce5f1] p-6">Loading customers...</p>
              ) : customerError ? (
                <div className="border-t border-[#dce5f1] p-6">
                  <p className="mb-3 text-[#b21e3d]">{customerError}</p>
                  <button
                    className={`${buttonClass} bg-[#123a80] text-[#ffffff] hover:bg-[#174db1]`}
                    onClick={loadCustomers}
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredCustomers.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="border-y border-[#dce5f1] bg-[#123a80] text-white">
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
                    <tbody className="divide-y divide-[#dce5f1]">
                      {filteredCustomers.map((customer) => (
                        <tr
                          key={customer.id}
                          className="hover:bg-[#f4f7fb]"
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
                              className="mr-3 font-semibold text-[#1949a0]"
                              onClick={() =>
                                openCustomerDialog("edit", customer)
                              }
                            >
                              <Icon name="edit" className="mr-1 inline size-4"/> Edit
                            </button>
                            <button
                              className="font-semibold text-[#b21e3d]"
                              onClick={() =>
                                openCustomerDialog("delete", customer)
                              }
                            >
                              <Icon name="trash" className="mr-1 inline size-4"/> Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="border-t border-[#dce5f1] p-6">No customers found.</p>
              )}

              {!customerLoading && !customerError && (
                <p className="border-t border-[#dce5f1] px-4 py-3 text-xs text-[#50647e]">
                  Showing {filteredCustomers.length} of {customers.length} customers
                </p>
              )}
            </section>
          </>
        )}

        {/* SUPPLIERS TAB */}
        {activeTab === "suppliers" && (
          <>
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-6 text-[#123a80] shadow-sm sm:px-8">
              <div>
                <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Supplier Management</h1>
                <p className="mt-3 text-sm text-[#50647e]">Manage all your suppliers in one place.</p>
              </div>
              <button
                className={`${buttonClass} bg-[#123a80] text-[#ffffff] hover:bg-[#174db1]`}
                onClick={()=>openSupplierDialog("create")}
                disabled={supplierLoading || Boolean(supplierError)}
              >
                <Icon name="plus" className="mr-1 inline size-4"/> Add Supplier
              </button>
            </section>
            <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {[
                ["Total Suppliers",suppliers.length],
                ["Active Suppliers",activeSuppliers],
                ["Inactive Suppliers",suppliers.length-activeSuppliers],
                ["Cities",new Set(suppliers.map(item=>item.city?.trim().toLowerCase()).filter(Boolean)).size],
              ].map(([label,value])=>(
                <div key={label} className="rounded-2xl border border-[#dce5f1] bg-[#ffffff] p-5 shadow-[0_6px_24px_#192d4d08] motion-safe:transition-all motion-safe:duration-200 hover:shadow-md">
                  <p className="text-sm text-[#50647e]">{label}</p>
                  <p className="mt-2 text-3xl font-bold">{supplierLoading || supplierError ? "—" : value}</p>
                </div>
              ))}
            </section>
            <section className="overflow-hidden rounded-2xl border border-[#dce5f1] bg-white shadow-[0_6px_24px_#192d4d08]">
              <div className="space-y-4 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h2 className="text-xl font-bold">Supplier Directory</h2><p className="mt-1 text-sm text-slate-500">Contact information, supplied materials and vendor status.</p></div>
                  <button className={buttonClass+" border border-slate-200 text-[#123a80] hover:bg-slate-50"} onClick={loadSuppliers} disabled={supplierLoading||supplierSaving}><Icon name="refresh" className="mr-1 inline size-4"/> Refresh</button>
                </div>
                <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
                  <label className="relative block"><Icon name="search" className="absolute left-3 top-3 size-5 text-slate-400"/><input className={inputClass+" pl-11"} value={supplierSearch} onChange={e=>setSupplierSearch(e.target.value)} aria-label="Search suppliers" placeholder="Search company, materials, contact or city..."/></label>
                  <select className={inputClass} value={supplierFilter} onChange={e=>setSupplierFilter(e.target.value)} aria-label="Filter supplier status"><option value="">All statuses</option><option value="Active">Active</option><option value="Inactive">Inactive</option></select>
                </div>
              </div>
              {supplierLoading ? <p className="border-t border-slate-200 p-6" role="status">Loading suppliers...</p> : supplierError ? (
                <div className="border-t border-slate-200 p-6"><p className="mb-3 text-sm text-[#b21e3d]" role="alert">{supplierError}</p><button className={buttonClass+" bg-[#123a80] text-white"} onClick={loadSuppliers}>Try again</button></div>
              ) : filteredSuppliers.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[940px] text-left text-sm">
                    <thead className="bg-[#123a80] text-white"><tr>{["Supplier","Contact","Supplied items","Location","Payment terms","Status","Actions"].map(heading=><th className="px-4 py-3 text-xs font-semibold" key={heading} scope="col">{heading}</th>)}</tr></thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredSuppliers.map(supplier=>(
                        <tr key={supplier.id} className="align-top hover:bg-slate-50">
                          <td className="px-4 py-4"><div className="flex min-w-[170px] items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#123a80]"><Icon name="truck"/></span><div><p className="font-bold text-[#102444]">{supplier.name}</p><p className="mt-1 text-xs text-slate-500">{supplier.contactPerson||"No contact person"}</p></div></div></td>
                          <td className="px-4 py-4"><p className="whitespace-nowrap font-medium">{supplier.phone}</p><p className="mt-1 max-w-[200px] break-all text-xs text-slate-500">{supplier.email||"—"}</p></td>
                          <td className="max-w-[260px] whitespace-normal break-words px-4 py-4 font-medium">{supplier.materials}</td>
                          <td className="max-w-[180px] whitespace-normal break-words px-4 py-4"><p className="font-medium">{supplier.city||"—"}</p><p className="mt-1 text-xs text-slate-500">{supplier.address||""}</p></td>
                          <td className="max-w-[140px] break-words px-4 py-4">{supplier.paymentTerms||"—"}</td>
                          <td className="px-4 py-4"><span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold "+(supplierStatusClass[supplier.status]||supplierStatusClass.Inactive)}><span className={"size-1.5 rounded-full "+(supplier.status==="Active"?"bg-emerald-600":"bg-slate-400")}/>{supplier.status}</span></td>
                          <td className="whitespace-nowrap px-4 py-4"><div className="flex gap-2">
                            <button aria-label={`Edit ${supplier.name}`} onClick={()=>openSupplierDialog("edit",supplier)} className="rounded-lg bg-blue-50 px-2.5 py-2 font-semibold text-[#1949a0] hover:bg-blue-100"><Icon name="edit" className="mr-1 inline size-4"/> Edit</button>
                            <button aria-label={`Delete ${supplier.name}`} onClick={()=>openSupplierDialog("delete",supplier)} className="rounded-lg bg-rose-50 px-2.5 py-2 font-semibold text-[#b21e3d] hover:bg-rose-100"><Icon name="trash" className="inline size-4"/></button>
                          </div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid place-items-center gap-2 border-t border-slate-200 p-12 text-center"><span className="grid size-14 place-items-center rounded-2xl bg-blue-50 text-[#123a80]"><Icon name="truck" className="size-7"/></span><h3 className="font-bold">{suppliers.length?"No matching suppliers":"No suppliers yet"}</h3><p className="text-sm text-slate-500">{suppliers.length?"Try another search or status filter.":"Add your first bakery supplier to get started."}</p>{suppliers.length>0?<button onClick={()=>{setSupplierSearch("");setSupplierFilter("");}} className={buttonClass+" mt-2 border border-slate-200 text-[#123a80]"}>Clear filters</button>:<button onClick={()=>openSupplierDialog("create")} className={buttonClass+" mt-2 bg-[#123a80] text-white"}>Add supplier</button>}</div>
              )}
              {!supplierLoading&&!supplierError&&<p className="border-t border-[#dce5f1] px-4 py-3 text-xs text-slate-500">Showing {filteredSuppliers.length} of {suppliers.length} suppliers</p>}
            </section>
          </>
        )}

        {/* ORDERS TAB */}
        {activeTab === "orders" && (
          <>
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-6 text-[#123a80] shadow-sm sm:px-8">
              <div>
              
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Customer Orders
              </h1>
              <p className="mt-3 text-sm text-[#50647e]">
                Manage online and manual orders, products and deliveries.
              </p>
              
              </div>
              <button
                className={`${buttonClass} bg-[#123a80] text-[#ffffff] hover:bg-[#174db1]`}
                onClick={() =>
                  Promise.all([
                    loadOrders(),
                    loadCustomers(),
                    loadProducts(),
                  ])
                }
                disabled={orderLoading}
              >
                <Icon name="refresh" className="mr-1 inline size-4"/> Refresh Dashboard
              </button>
            </section>

            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                ["Total Orders", orders.length, "All orders"],
                ["Pending Orders", pendingOrders, "Awaiting confirmation"],
                ["Delivered Orders", deliveredOrders, "Successfully delivered"],
                [
                  "Order Value",
                  currency.format(totalSales),
                  "Excluding cancelled orders",
                ],
              ].map(([label,value,detail],index)=><StatCard key={label} label={label} value={orderLoading||orderError?"—":value} detail={detail} icon={["receipt","clock","check","wallet"][index]} tone={["blue","gold","green","blue"][index]}/>)}
            </section>

            <section className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#dce5f1] bg-[#ffffff] p-5 shadow-[0_6px_24px_#192d4d08] motion-safe:transition-all motion-safe:duration-200 hover:shadow-md">
                <p className="text-sm text-[#50647e]">Online Orders</p>
                <p className="mt-2 text-3xl font-bold text-[#1949a0]">
                  {onlineOrders}
                </p>
              </div>
              <div className="rounded-2xl border border-[#dce5f1] bg-[#ffffff] p-5 shadow-[0_6px_24px_#192d4d08] motion-safe:transition-all motion-safe:duration-200 hover:shadow-md">
                <p className="text-sm text-[#50647e]">Manual Orders</p>
                <p className="mt-2 text-3xl font-bold text-[#1949a0]">
                  {manualOrders}
                </p>
              </div>
            </section>

            {/* UNLIMITED MULTIPLE PRODUCT MANUAL ORDER */}
            {showOrderForm&&<section id="create-bakery-order" className="scroll-mt-24 rounded-2xl border border-[#dce5f1] bg-[#ffffff] p-5 shadow-[0_6px_24px_#192d4d08] motion-safe:transition-all motion-safe:duration-200 hover:shadow-md sm:p-6">
              <div className="mb-5">
                <button type="button" onClick={()=>setShowOrderForm(false)} className="float-right rounded-lg border border-slate-200 p-2 hover:bg-slate-100" aria-label="Close order form"><Icon name="close"/></button>
                <p className="text-sm font-semibold text-[#1949a0]">Manual bakery order</p>
                <h2 className="mt-1 text-xl font-bold">
                  Create New Order
                </h2>
                <p className="mt-1 text-sm text-[#50647e]">
                  Select one customer and add unlimited products to a single order.
                </p>
              </div>

              {customerError || productError ? (
                <p className="rounded-xl bg-[#fff0f1] p-3 text-sm text-[#b21e3d]">
                  Please fix customer or product loading errors first.
                </p>
              ) : customerLoading || productLoading ? (
                <p className="text-sm text-[#50647e]">
                  Loading customers and products...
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
                        if (e.target.value === "__add_customer__") {
                          openCustomerDialog("create", null, true);
                          return;
                        }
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
                      <option value="__add_customer__" className="bg-[#123a80] font-bold text-white" style={{backgroundColor:"#123a80",color:"#ffffff",fontWeight:700}}>＋ Add Customer</option>
                      {customers.map((customer) => (
                        <option
                          key={customer.id}
                          value={customer.id}
                        >
                          {customer.name} - {customer.phone}
                        </option>
                      ))}
                    </select>
                    <button type="button" onClick={()=>openCustomerDialog("create", null, true)} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#123a80] bg-[#123a80] px-4 py-2.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#174db1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123a80]"><Icon name="plus" className="size-4"/> Add Customer</button>
                  </div>

                  {/* PRODUCT HEADER */}
                  <div className="sticky top-[72px] z-20 flex flex-wrap items-center justify-between gap-3 border-y border-[#dce5f1] bg-white py-4 shadow-sm">
                    <div>
                      <h3 className="text-lg font-bold">
                        Order Products
                      </h3>
                      <p className="text-xs text-[#50647e]">
                        Add as many products as you need. Repeated products are also allowed.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addManualOrderItem}
                      className={`${buttonClass} bg-[#f8eedb] text-[#975300] hover:bg-[#eee1c4]`}
                    >
                      <Icon name="plus" className="mr-1 inline size-4"/> Add Another Product
                    </button>
                  </div>

                  {/* PRODUCT ROWS */}
                  <div id="order-product-rows" className="max-h-[55vh] overflow-y-auto space-y-4 pr-1">
                    {manualOrder.items.map((item, index) => {
                      const selectedProduct = products.find(
                        (p) => p.id === item.productId
                      );

                      return (
                        <div
                          key={item.rowId}
                          className="rounded-2xl border border-[#e3e8ef] bg-[#f8fafc] p-4 shadow-[0_6px_24px_#192d4d08] motion-safe:transition-all motion-safe:duration-200 hover:shadow-md sm:p-5"
                        >
                          <div className="mb-4 flex items-center justify-between">
                            <div>
                              <h4 className="font-bold text-[#846127]">
                                Product #{index + 1}
                              </h4>
                              <p className="text-xs text-[#50647e]">
                                Select product and enter quantity
                              </p>
                            </div>

                            {manualOrder.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  removeManualOrderItem(index)
                                }
                                className="rounded-lg bg-[#fff0f1] px-3 py-2 text-sm font-semibold text-[#b21e3d] hover:bg-[#ffe0e5]"
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[#556780]">
                                Product
                              </label>

                              <select
                                className={inputClass}
                                value={item.productId}
                                onChange={(e) => {
                                  if (e.target.value === "__add_product__") {
                                    openProductDialog("create", null, index);
                                    return;
                                  }
                                  updateManualOrderItem(index, "productId", e.target.value);
                                }}
                                required
                              >
                                <option value="">Choose Product</option>
                                <option value="__add_product__" className="bg-[#123a80] font-bold text-white" style={{backgroundColor:"#123a80",color:"#ffffff",fontWeight:700}}>＋ Add Product</option>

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
                              <button type="button" onClick={()=>openProductDialog("create", null, index)} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#123a80] bg-[#123a80] px-4 py-2.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#174db1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123a80]"><Icon name="plus" className="size-4"/> Add Product</button>
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[#556780]">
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
                              <label className="mb-1 block text-xs font-semibold text-[#556780]">
                                Subtotal
                              </label>

                              <div className="rounded-xl border border-[#e3e8ef] bg-[#ffffff] px-3 py-2.5 font-bold text-[#975300]">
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
                            <p className="mt-3 rounded-lg bg-[#ffffff] p-3 text-xs text-[#556780]">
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
                  <div className="rounded-2xl border border-[#e3e8ef] bg-[#fff7e8] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#846127]">
                          Total Order Amount
                        </p>
                        <p className="mt-1 text-xs text-[#50647e]">
                          {manualOrder.items.length} product row(s)
                        </p>
                      </div>

                      <p className="text-2xl font-bold text-[#975300]">
                        {currency.format(manualOrderTotal)}
                      </p>
                    </div>
                  </div>

                  {manualOrderError && (
                    <p className="rounded-xl bg-[#fff0f1] p-3 text-sm text-[#b21e3d]">
                      {manualOrderError}
                    </p>
                  )}

                  {manualOrderSuccess && (
                    <p className="rounded-xl bg-[#e8f7ef] p-3 text-sm text-[#096842]">
                      {manualOrderSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={manualOrderSaving}
                    className={`${buttonClass} w-full bg-[#08764c] py-3 text-white hover:bg-[#065d3d]`}
                  >
                    {manualOrderSaving
                      ? "Creating Order..."
                      : <><Icon name="check" className="mr-1 inline size-5"/> Create order</>}
                  </button>
                </form>
              )}
            </section>}

            {/* ALL ORDERS */}
            <section className="overflow-hidden rounded-2xl border border-[#dce5f1] bg-[#ffffff] shadow-[0_6px_24px_#192d4d08] motion-safe:transition-all motion-safe:duration-200 hover:shadow-md">
              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">
                      All Customer Orders
                    </h2>
                    <p className="text-sm text-[#50647e]">
                      View complete customer and order information.
                    </p>
                  </div>

                  <span className="rounded-full bg-[#f8eedb] px-3 py-1 text-sm font-semibold text-[#975300]">
                    {filteredOrders.length} Orders
                  </span>
                </div>

                <div className="relative"><Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-[#123a80]"/><input className={inputClass+" pl-11"} placeholder="Search customer, phone, product or order..." aria-label="Search orders" value={orderSearch} onChange={e=>setOrderSearch(e.target.value)}/></div>
                <div className="flex flex-wrap gap-2" aria-label="Filter orders by status">{[["","All orders"],...Object.keys(orderVisuals).map(x=>[x,x])].map(([value,label])=><button type="button" aria-pressed={orderFilter===value} key={value} onClick={()=>setOrderFilter(value)} className={"inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold motion-safe:transition-colors "+(orderFilter===value?"border-[#081b36] bg-[#081b36] text-white":"border-[#dce5f1] bg-white text-slate-700 hover:border-[#123a80] hover:bg-blue-50")}>{value&&<Icon name={orderVisuals[value].icon} className="size-4"/>}{label}<span className={"rounded px-1.5 py-0.5 "+(orderFilter===value?"bg-white/15":"bg-slate-100")}>{value?orders.filter(o=>o.status===value).length:orders.length}</span></button>)}</div>
              </div>

              {orderLoading ? (
                <p className="border-t border-[#dce5f1] p-6 text-sm text-[#50647e]">
                  Loading orders...
                </p>
              ) : orderError ? (
                <div className="border-t border-[#dce5f1] p-6">
                  <p className="mb-3 text-sm text-[#b21e3d]">
                    {orderError}
                  </p>
                  <button
                    className={`${buttonClass} bg-[#123a80] text-[#ffffff] hover:bg-[#174db1]`}
                    onClick={loadOrders}
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="border-t border-[#dce5f1] p-10 text-center">
                  <div className="text-4xl"><Icon name="box" className="mx-auto size-12 text-[#123a80]"/></div>
                  <h3 className="mt-3 font-bold">No Orders Found</h3>
                  <p className="mt-1 text-sm text-[#50647e]">
                    Orders will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-6 border-t border-[#dce5f1] bg-[#f5f7fb] p-4 sm:p-6">
                  {filteredOrders.map(order=><OrderCard key={order.id} order={order} products={products} updating={orderStatusUpdating} onStatus={updateOrderStatus}/>)}
                </div>
              )}

              {!orderLoading && !orderError && (
                <p className="border-t border-[#dce5f1] px-4 py-3 text-xs text-[#50647e]">
                  Showing {filteredOrders.length} of {orders.length} orders.
                </p>
              )}
            </section>
          </>
        )}
        </main>
      </div>

      {actionSuccess && (
        <SuccessDialog
          success={actionSuccess}
          onClose={() => setActionSuccess(null)}
        />
      )}

      {/* PRODUCT DIALOG */}
      {productDialog && (
        <FormDialog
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
              <p className="text-sm text-[#556780]">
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
                      list={key==="category"?"bakery-categories":undefined}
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

            <datalist id="bakery-categories">{Object.keys(categoryIcons).map(name=><option key={name} value={name}/>)}</datalist>
            {productFormError && (
              <p className="text-sm text-[#b21e3d]">
                {productFormError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={`${buttonClass} border border-[#dce5f1]`}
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
                    : "bg-[#123a80] text-[#ffffff] hover:bg-[#174db1]"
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
        </FormDialog>
      )}

      {/* SUPPLIER DIALOG */}
      {supplierDialog && (
        <FormDialog onCancel={e=>{e.preventDefault();if(!supplierSaving)setSupplierDialog(null);}}>
          <form onSubmit={saveSupplier} className="space-y-4">
            <div className="flex items-center gap-3"><span className={"grid size-11 place-items-center rounded-xl "+(supplierDialog.type==="delete"?"bg-rose-50 text-[#b21e3d]":"bg-blue-50 text-[#123a80]")}><Icon name={supplierDialog.type==="delete"?"trash":"truck"}/></span><div><h2 className="text-xl font-bold">{{create:"Add Supplier",edit:"Edit Supplier",delete:"Delete Supplier"}[supplierDialog.type]}</h2></div></div>
            {supplierDialog.type==="delete" ? (
              <div className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-900">Permanently remove <strong>{supplierDialog.supplier.name}</strong> from your supplier directory?</div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {supplierFields.map(({key,label,required,type,maxLength,wide,multiline})=>(
                  <label key={key} className={"grid gap-1 text-sm font-medium "+(wide?"sm:col-span-2":"")}>
                    {label}{required?" *":""}
                    {multiline?<textarea className={inputClass} rows={3} maxLength={maxLength} disabled={supplierSaving} value={supplierForm[key]} onChange={e=>setSupplierForm(form=>({...form,[key]:e.target.value}))}/>:<input className={inputClass} type={type||"text"} maxLength={maxLength} required={required} disabled={supplierSaving} value={supplierForm[key]} onChange={e=>setSupplierForm(form=>({...form,[key]:e.target.value}))}/>}
                  </label>
                ))}
                <label className="grid gap-1 text-sm font-medium sm:col-span-2">Status<select className={inputClass} value={supplierForm.status} disabled={supplierSaving} onChange={e=>setSupplierForm(form=>({...form,status:e.target.value}))}><option value="Active">Active</option><option value="Inactive">Inactive</option></select></label>
              </div>
            )}
            {supplierFormError&&<p className="rounded-xl bg-rose-50 p-3 text-sm text-[#b21e3d]" role="alert">{supplierFormError}</p>}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button type="button" className={buttonClass+" border border-[#dce5f1]"} disabled={supplierSaving} onClick={()=>setSupplierDialog(null)}>Cancel</button>
              <button type="submit" disabled={supplierSaving} className={buttonClass+(supplierDialog.type==="delete"?" bg-[#b21e3d] text-white hover:bg-rose-800":" bg-[#123a80] text-white hover:bg-[#174db1]")}>{supplierSaving?"Saving...":supplierDialog.type==="delete"?"Delete supplier":supplierDialog.type==="edit"?"Update supplier":"Save supplier"}</button>
            </div>
          </form>
        </FormDialog>
      )}

      {/* CUSTOMER DIALOG */}
      {customerDialog && (
        <FormDialog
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
              <p className="text-sm text-[#556780]">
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
              <p className="text-sm text-[#b21e3d]">
                {customerFormError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={`${buttonClass} border border-[#dce5f1]`}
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
                    : "bg-[#123a80] text-[#ffffff] hover:bg-[#174db1]"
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
        </FormDialog>
      )}
    </div>
    
  );
}
