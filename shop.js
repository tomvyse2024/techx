import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cfg = window.TECHX_SUPABASE_URL && !window.TECHX_SUPABASE_URL.startsWith("YOUR_");
const key = window.TECHX_SUPABASE_ANON_KEY && !window.TECHX_SUPABASE_ANON_KEY.startsWith("YOUR_");
if (cfg && key) {
  const db = createClient(window.TECHX_SUPABASE_URL, window.TECHX_SUPABASE_ANON_KEY);
  const grid = document.querySelector(".product-grid");
  if (grid) {
    grid.innerHTML = '<div class="store-loading">Loading TECH X products…</div>';
    const { data, error } = await db.from("products").select("*").eq("active", true).order("created_at", {ascending:false});
    if (error) grid.innerHTML = '<p class="store-loading">Product catalogue is temporarily unavailable.</p>';
    else if (!data.length) grid.innerHTML = '<p class="store-loading">New products are coming soon. Please check back.</p>';
    else grid.innerHTML = data.map(p => {
      const stock = Number(p.stock || 0);
      const status = stock < 1 ? "SOLD OUT" : stock === 1 ? "LOW STOCK" : "IN STOCK";
      const image = (p.image_urls || [])[0] || "";
      const msg = ["မင်္ဂလာပါ TECH X။","ဒီပစ္စည်းလေးကို Order တင်ချင်လို့ပါ။","Product: " + p.name,"Item Code: " + p.item_code,"Price: " + Number(p.price).toLocaleString("en-US") + " Ks","Stock Status: " + status,stock < 1 ? "ရရှိနိုင်မယ့်အချိန်လေး သိချင်ပါတယ်။" : "မှာယူချင်ပါတယ်။"].join("\n");
      const tg = "https://t.me/techxmm?text=" + encodeURIComponent(msg);
      const tt = "https://www.tiktok.com/@techxmm?_r=1&_t=ZS-9C9xIamf7BK";
      return `<article class="store-product"><div class="store-image">${image ? `<img src="${escapeAttr(image)}" alt="${escapeAttr(p.name)}" loading="lazy">` : '<div class="store-no-image">TECH X</div>'}<span class="store-stock ${stock < 1 ? "out" : stock === 1 ? "low" : ""}">${status}</span></div><div class="store-info"><small>${escapeHtml(p.item_code)} · ${escapeHtml(p.category || "")}</small><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description || "")}</p><strong>${Number(p.price).toLocaleString("en-US")} Ks</strong><div class="store-actions"><a href="${tg}" target="_blank" rel="noopener">ORDER ON TELEGRAM ↗</a><a class="store-tiktok" href="${tt}" target="_blank" rel="noopener">TIKTOK DM ↗</a></div></div></article>`;
    }).join("");
  }
}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function escapeAttr(s=""){return escapeHtml(s);}
