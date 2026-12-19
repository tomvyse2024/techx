import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const $ = (id) => document.getElementById(id);
const url = window.TECHX_SUPABASE_URL;
const anon = window.TECHX_SUPABASE_ANON_KEY;
const ready = url && !url.startsWith("YOUR_") && anon && !anon.startsWith("YOUR_");
const loginBox = $("loginBox");
const app = $("app");
const notice = $("notice");
const form = $("productForm");
let db = null;
let editing = null;
let products = [];
let retainedImages = [];
let previewUrls = [];

function say(message, kind = "") {
  notice.textContent = message;
  notice.className = "status " + kind;
}
function revokePreviews() {
  previewUrls.forEach(URL.revokeObjectURL);
  previewUrls = [];
}
function showPreviews(newFiles = []) {
  const wrap = $("imagePreview");
  revokePreviews();
  const existing = retainedImages.map((src, index) =>
    '<div class="preview-item"><img src="' + escapeAttr(src) + '" alt="Product photo"><button type="button" class="remove-image" data-remove-existing="' + index + '" aria-label="Remove photo">×</button></div>'
  );
  const fresh = newFiles.map(file => {
    const src = URL.createObjectURL(file);
    previewUrls.push(src);
    return '<div class="preview-item"><img src="' + src + '" alt="New product photo"><span class="new-photo-label">NEW</span></div>';
  });
  wrap.innerHTML = [...existing, ...fresh].join("") || '<span class="muted">No photos selected yet.</span>';
  wrap.querySelectorAll("[data-remove-existing]").forEach(button => {
    button.addEventListener("click", () => {
      retainedImages.splice(Number(button.dataset.removeExisting), 1);
      showPreviews([...$("images").files]);
    });
  });
}

if (!ready) {
  say("Supabase ချိတ်ဆက်မှု မပြီးသေးပါ။ supabase-config.js ထဲမှာ Project URL နဲ့ Publishable Key ထည့်ပါ။", "error");
  loginBox.classList.remove("hidden");
} else {
  db = createClient(url, anon);
  db.auth.getSession().then(({ data, error }) => {
    if (error) say(error.message, "error");
    showSession(data?.session || null);
  });
  db.auth.onAuthStateChange((_event, session) => showSession(session));
}

async function showSession(session) {
  loginBox.classList.toggle("hidden", !!session);
  app.classList.toggle("hidden", !session);
  if (session && db) await loadProducts();
}

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!db) return;
  say("Logging in…");
  const { data, error } = await db.auth.signInWithPassword({
    email: $("email").value.trim(),
    password: $("password").value
  });
  if (error) say(error.message, "error");
  else showSession(data.session);
});

$("logout").addEventListener("click", async () => {
  if (!db) return;
  const { error } = await db.auth.signOut();
  if (error) say(error.message, "error");
  else showSession(null);
});
$("newProduct").addEventListener("click", resetForm);
$("cancelEdit").addEventListener("click", resetForm);
$("images").addEventListener("change", () => {
  const files = [...$("images").files];
  if (files.some(file => !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
    say("JPG, PNG, WEBP ပုံဖိုင်များသာ တင်နိုင်ပါတယ်။", "error");
    $("images").value = "";
    showPreviews();
    return;
  }
  if (files.some(file => file.size > 5 * 1024 * 1024)) {
    say("ပုံတစ်ပုံချင်းစီ 5MB ထက် မကျော်ရပါ။", "error");
    $("images").value = "";
    showPreviews();
    return;
  }
  if (retainedImages.length + files.length > 8) {
    say("Product တစ်ခုမှာ ပုံ 8 ပုံအထိသာ ထည့်နိုင်ပါတယ်။", "error");
    $("images").value = "";
    showPreviews();
    return;
  }
  showPreviews(files);
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!db) return;
  const files = [...$("images").files];
  if (retainedImages.length + files.length > 8) {
    say("Product တစ်ခုမှာ ပုံ 8 ပုံအထိသာ ထည့်နိုင်ပါတယ်။", "error");
    return;
  }
  $("saveProduct").disabled = true;
  say("Saving product and uploading photos…");
  try {
    const imageUrls = [...retainedImages];
    for (const file of files) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = crypto.randomUUID() + "-" + safeName;
      const { error: uploadError } = await db.storage.from("product-images")
        .upload(path, file, { upsert: false, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data } = db.storage.from("product-images").getPublicUrl(path);
      imageUrls.push(data.publicUrl);
    }

    const product = {
      item_code: $("item_code").value.trim(),
      name: $("name").value.trim(),
      category: $("category").value,
      brand: $("brand").value.trim(),
      condition: $("condition").value,
      price: Number($("price").value),
      old_price: $("old_price").value ? Number($("old_price").value) : null,
      stock: Number($("stock").value),
      description: $("description").value.trim(),
      image_urls: imageUrls,
      active: $("active").checked,
      updated_at: new Date().toISOString()
    };
    const query = editing
      ? db.from("products").update(product).eq("id", editing.id)
      : db.from("products").insert(product);
    const { error } = await query;
    if (error) throw error;

    const removed = editing ? (editing.image_urls || []).filter(src => !retainedImages.includes(src)) : [];
    if (removed.length) await removeStoredImages(removed);
    say("Product saved successfully.", "ok");
    resetForm();
    await loadProducts();
  } catch (error) {
    console.error(error);
    say(error.message || "Product save failed. Please try again.", "error");
  } finally {
    $("saveProduct").disabled = false;
  }
});

$("search").addEventListener("input", renderRows);

async function loadProducts() {
  say("Loading products…");
  const { data, error } = await db.from("products").select("*").order("created_at", { ascending: false });
  if (error) {
    say(error.message, "error");
    return;
  }
  products = data || [];
  $("totalCount").textContent = products.length;
  $("stockCount").textContent = products.reduce((sum, product) => sum + Number(product.stock || 0), 0);
  $("visibleCount").textContent = products.filter(product => product.active).length;
  renderRows();
  await loadOrders();
  say("Product list and orders updated.", "ok");
}

function renderRows() {
  const query = $("search").value.trim().toLowerCase();
  const matches = products.filter(product =>
    [product.name, product.item_code, product.category].some(value => String(value || "").toLowerCase().includes(query))
  );
  $("rows").innerHTML = matches.map(product => {
    const photo = product.image_urls?.[0]
      ? '<img class="row-thumb" src="' + escapeAttr(product.image_urls[0]) + '" alt="">'
      : '<span class="row-thumb row-placeholder">TX</span>';
    return '<tr><td><div class="row-product">' + photo + '<div><b>' + escapeHtml(product.name) +
      '</b><br><small>' + escapeHtml(product.item_code) + '</small></div></div></td><td>' +
      Number(product.price).toLocaleString("en-US") + ' Ks</td><td>' + Number(product.stock || 0) +
      '</td><td>' + (product.active ? '<span class="visibility visible">Visible</span>' : '<span class="visibility">Hidden</span>') +
      '</td><td><div class="actions"><button type="button" class="secondary" data-edit="' + product.id +
      '">Edit</button><button type="button" class="danger" data-del="' + product.id + '">Delete</button></div></td></tr>';
  }).join("") || '<tr><td colspan="5" class="muted">No products found.</td></tr>';

  $("rows").querySelectorAll("[data-edit]").forEach(button =>
    button.addEventListener("click", () => editProduct(button.dataset.edit))
  );
  $("rows").querySelectorAll("[data-del]").forEach(button =>
    button.addEventListener("click", () => deleteProduct(button.dataset.del))
  );
}

function editProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;
  editing = product;
  retainedImages = [...(product.image_urls || [])];
  ["item_code", "name", "category", "brand", "condition", "price", "old_price", "stock", "description"]
    .forEach(key => $(key).value = product[key] ?? "");
  $("active").checked = !!product.active;
  $("images").value = "";
  $("formTitle").textContent = "Edit Product · " + product.item_code;
  $("cancelEdit").classList.remove("hidden");
  showPreviews();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product || !confirm("Delete " + product.name + "? This cannot be undone.")) return;
  say("Deleting product…");
  const { error } = await db.from("products").delete().eq("id", id);
  if (error) {
    say(error.message, "error");
    return;
  }
  await removeStoredImages(product.image_urls || []);
  say("Product deleted.", "ok");
  await loadProducts();
}

async function removeStoredImages(urls) {
  if (!urls.length) return;
  const paths = urls.map(src => {
    const marker = "/storage/v1/object/public/product-images/";
    const index = src.indexOf(marker);
    return index >= 0 ? decodeURIComponent(src.slice(index + marker.length)) : null;
  }).filter(Boolean);
  if (paths.length) {
    const { error } = await db.storage.from("product-images").remove(paths);
    if (error) console.warn("Could not remove some product photos:", error.message);
  }
}

function resetForm() {
  editing = null;
  retainedImages = [];
  revokePreviews();
  form.reset();
  $("active").checked = true;
  $("images").value = "";
  $("formTitle").textContent = "Add Product";
  $("cancelEdit").classList.add("hidden");
  showPreviews();
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[char]));
}
function escapeAttr(value = "") { return escapeHtml(value); }

showPreviews();

async function loadOrders(){
 const body=$("orderRows");if(!body)return;
 const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false}).limit(100);
 if(error){body.innerHTML='<tr><td colspan="6" class="muted">Order table not ready: '+escapeHtml(error.message)+'</td></tr>';return}
 body.innerHTML=(data||[]).map(o=>{
  const items=Array.isArray(o.items)?o.items:[];
  const summary=items.map(i=>escapeHtml(i.item_code||i.name)+" × "+Number(i.quantity||0)).join("<br>");
  return '<tr><td><small>'+escapeHtml(o.id.slice(0,8))+'</small><br><small>'+new Date(o.created_at).toLocaleString()+'</small></td><td><b>'+escapeHtml(o.customer_name)+'</b><br><a href="tel:'+escapeAttr(o.customer_phone)+'">'+escapeHtml(o.customer_phone)+'</a><br><small>'+escapeHtml(o.customer_address||"")+'</small></td><td>'+summary+'</td><td>'+Number(o.total).toLocaleString("en-US")+' Ks</td><td><span class="visibility">'+escapeHtml(o.status)+'</span></td><td><select data-order-status="'+o.id+'"><option value="new" '+(o.status==="new"?"selected":"")+'>New</option><option value="confirmed" '+(o.status==="confirmed"?"selected":"")+'>Confirmed</option><option value="completed" '+(o.status==="completed"?"selected":"")+'>Completed</option><option value="cancelled" '+(o.status==="cancelled"?"selected":"")+'>Cancelled</option></select></td></tr>'
 }).join("")||'<tr><td colspan="6" class="muted">No customer orders yet.</td></tr>';
 body.querySelectorAll("[data-order-status]").forEach(sel=>sel.addEventListener("change",async()=>{const {error}=await db.from("orders").update({status:sel.value}).eq("id",sel.dataset.orderStatus);if(error){say("Order status update failed: "+error.message,"error");return}say("Order status updated.","ok")}));
}
