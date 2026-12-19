import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const $ = (id) => document.getElementById(id);
const grid = document.querySelector(".store-grid");
const searchInput = $("productSearch");
const sortSelect = $("productSort");
const filters = $("categoryFilters");
const countLabel = $("productCount");
const configReady = window.TECHX_SUPABASE_URL && !window.TECHX_SUPABASE_URL.startsWith("YOUR_")
  && window.TECHX_SUPABASE_ANON_KEY && !window.TECHX_SUPABASE_ANON_KEY.startsWith("YOUR_");
const TIKTOK_URL = "https://www.tiktok.com/@techxmm";
let allProducts = [];
let selectedCategory = "All";

if (grid) {
  if (!configReady) {
    grid.innerHTML = '<div class="store-loading">TECH X catalogue is being prepared. Please contact us for current stock.</div>';
    if (countLabel) countLabel.textContent = "Catalogue setup in progress";
  } else {
    const db = createClient(window.TECHX_SUPABASE_URL, window.TECHX_SUPABASE_ANON_KEY);
    loadCatalogue(db);
  }
}

async function loadCatalogue(db) {
  try {
    const { data, error } = await db.from("products")
      .select("id,item_code,name,category,brand,condition,price,old_price,stock,description,image_urls,active,created_at")
      .eq("active", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    allProducts = data || [];
    buildCategoryFilters();
    renderProducts();
  } catch (error) {
    console.error("TECH X catalogue:", error);
    grid.innerHTML = '<div class="store-loading">Product catalogue is temporarily unavailable. Please contact TECH X.</div>';
    if (countLabel) countLabel.textContent = "Unable to load products";
  }
}

function buildCategoryFilters() {
  if (!filters) return;
  const categories = [...new Set(allProducts.map(p => (p.category || "Other").trim()).filter(Boolean))].sort();
  filters.innerHTML = ['All', ...categories].map(category =>
    '<button type="button" class="category-chip ' + (category === selectedCategory ? "active" : "") +
    '" data-category="' + escapeAttr(category) + '">' + (category === "All" ? "All Products" : escapeHtml(category)) + '</button>'
  ).join("");
  filters.querySelectorAll("[data-category]").forEach(button => {
    button.addEventListener("click", () => {
      selectedCategory = button.dataset.category;
      filters.querySelectorAll(".category-chip").forEach(item => item.classList.toggle("active", item === button));
      renderProducts();
    });
  });
}

function renderProducts() {
  if (!grid) return;
  const query = (searchInput?.value || "").trim().toLowerCase();
  let products = allProducts.filter(p => {
    const categoryMatch = selectedCategory === "All" || p.category === selectedCategory;
    const searchMatch = [p.name, p.item_code, p.brand, p.category, p.description]
      .some(value => String(value || "").toLowerCase().includes(query));
    return categoryMatch && searchMatch;
  });
  const sort = sortSelect?.value || "newest";
  if (sort === "price-low") products.sort((a,b) => Number(a.price)-Number(b.price));
  if (sort === "price-high") products.sort((a,b) => Number(b.price)-Number(a.price));
  if (sort === "name") products.sort((a,b) => String(a.name).localeCompare(String(b.name)));
  if (countLabel) countLabel.textContent = products.length + " product" + (products.length === 1 ? "" : "s") + " available";
  if (!products.length) {
    grid.innerHTML = '<div class="store-loading">' + (allProducts.length ? "No products match your search." : "New products are coming soon. Please check back.") + '</div>';
    return;
  }
  grid.innerHTML = products.map(productCard).join("");
}

function productCard(p) {
  const stock = Math.max(0, Number(p.stock || 0));
  const status = stock === 0 ? "SOLD OUT" : stock === 1 ? "LOW STOCK" : "IN STOCK";
  const statusClass = stock === 0 ? "out" : stock === 1 ? "low" : "";
  const images = Array.isArray(p.image_urls) ? p.image_urls.filter(Boolean) : [];
  const image = images[0] || "";
  const message = [
    "မင်္ဂလာပါ TECH X။",
    "ဒီပစ္စည်းလေးကို Order တင်ချင်လို့ပါ။",
    "Product: " + p.name,
    "Item Code: " + p.item_code,
    "Price: " + Number(p.price).toLocaleString("en-US") + " Ks",
    "Stock Status: " + status,
    stock === 0 ? "ပြန်ရရှိနိုင်မယ့်အချိန်လေး သိချင်ပါတယ်။" : "မှာယူချင်ပါတယ်။"
  ].join("\n");
  const telegram = "https://t.me/techxmm?text=" + encodeURIComponent(message);
  const price = Number(p.price || 0).toLocaleString("en-US") + " Ks";
  const oldPrice = p.old_price && Number(p.old_price) > Number(p.price)
    ? '<del>' + Number(p.old_price).toLocaleString("en-US") + ' Ks</del>' : "";
  const imageMarkup = image
    ? '<img src="' + escapeAttr(image) + '" alt="' + escapeAttr(p.name) + '" loading="lazy">'
    : '<div class="store-no-image">TECH X</div>';
  return '<article class="store-product">' +
    '<div class="store-image">' + imageMarkup +
    '<span class="store-stock ' + statusClass + '">' + status + '</span>' +
    (images.length > 1 ? '<span class="store-photo-count">+' + (images.length - 1) + ' photos</span>' : '') +
    '</div><div class="store-info">' +
    '<small>' + escapeHtml(p.item_code || "") + ' · ' + escapeHtml(p.category || "") + '</small>' +
    '<h3>' + escapeHtml(p.name || "") + '</h3>' +
    '<div class="store-meta">' + escapeHtml([p.brand, p.condition].filter(Boolean).join(" · ")) + '</div>' +
    '<p>' + escapeHtml(p.description || "") + '</p>' +
    '<div class="store-price">' + oldPrice + '<strong>' + price + '</strong></div>' +
    '<div class="store-actions"><a href="' + telegram + '" target="_blank" rel="noopener">ORDER ON TELEGRAM ↗</a>' +
    '<a class="store-tiktok" href="' + TIKTOK_URL + '" target="_blank" rel="noopener">TIKTOK DM ↗</a></div>' +
    '</div></article>';
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[char]));
}
function escapeAttr(value = "") { return escapeHtml(value); }

searchInput?.addEventListener("input", renderProducts);
sortSelect?.addEventListener("change", renderProducts);
