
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
  db = window.supabase.createClient(url, anon);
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
      cost_price: Number($("cost_price").value || 0),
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
  renderPosProducts();
  await loadTodayPosSales();
  await loadOrders();
  await loadCashbook();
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
  ["item_code", "name", "category", "brand", "condition", "price", "cost_price", "old_price", "stock", "description"]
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
 const activeBody=$("orderRows"),completedBody=$("completedOrderRows");
 if(!activeBody||!completedBody)return;
 const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false}).limit(200);
 if(error){activeBody.innerHTML='<tr><td colspan="6" class="muted">'+escapeHtml(error.message)+'</td></tr>';return}
 const orders=data||[];
 const payment=o=>'<b>'+((o.payment_method||"cod")==="online"?"Online Payment":"Cash on Delivery")+'</b>'+(o.receipt_url?'<br><a href="'+escapeAttr(o.receipt_url)+'" target="_blank" rel="noopener">View receipt ↗</a>':((o.payment_method||"cod")==="online"?'<br><small>Receipt missing</small>':""));
 const customer=o=>'<b>'+escapeHtml(o.customer_name)+'</b><br><a href="tel:'+escapeAttr(o.customer_phone)+'">'+escapeHtml(o.customer_phone)+'</a><br><small>'+escapeHtml(o.customer_address||"")+'</small>';
 const items=o=>(Array.isArray(o.items)?o.items:[]).map(i=>escapeHtml(i.item_code||i.name)+" × "+Number(i.quantity||0)).join("<br>");
 const money=o=>Number(o.total||0).toLocaleString("en-US")+" Ks";
 const orderMeta=o=>'<small>'+escapeHtml(o.id.slice(0,8))+'</small><br><small>'+new Date(o.created_at).toLocaleString()+'</small>';
 const active=orders.filter(o=>o.status!=="completed");
 const completed=orders.filter(o=>o.status==="completed");
 activeBody.innerHTML=active.map(o=>{
  let actions='<span class="visibility">'+escapeHtml(o.status)+'</span>';
  if(o.status==="new")actions='<div class="actions"><button type="button" data-confirm="'+o.id+'">CONFIRM</button><button type="button" class="danger" data-decline="'+o.id+'">DECLINE</button></div>';
  else if(o.status==="confirmed")actions='<div class="actions">'+(o.payment_status==="paid"?'<span class="visibility visible">PAID</span>':(o.payment_method==="cod"?'<button type="button" data-paid="'+o.id+'" data-cod="1">MARK DELIVERED & PAID</button>':'<button type="button" data-paid="'+o.id+'">MARK PAYMENT RECEIVED</button>'))+'<button type="button" data-complete="'+o.id+'">MARK COMPLETE</button></div><small>Stock already adjusted</small>';
  return '<tr><td>'+orderMeta(o)+'</td><td>'+customer(o)+'</td><td>'+items(o)+'</td><td>'+payment(o)+'</td><td>'+money(o)+'</td><td>'+actions+'</td></tr>'
 }).join("")||'<tr><td colspan="6" class="muted">No active orders.</td></tr>';
 completedBody.innerHTML=completed.map(o=>'<tr><td>'+orderMeta(o)+'</td><td>'+customer(o)+'</td><td>'+items(o)+'</td><td>'+payment(o)+'</td><td>'+money(o)+'</td><td><span class="visibility visible">Completed</span></td></tr>').join("")||'<tr><td colspan="6" class="muted">No completed orders yet.</td></tr>';
 activeBody.querySelectorAll("[data-confirm]").forEach(b=>b.onclick=async()=>{if(!confirm("Confirm this order? Product stock will be reduced (never below zero)."))return;b.disabled=true;const {error}=await db.rpc("confirm_techx_order",{p_order_id:b.dataset.confirm});if(error){say("Order confirm failed: "+error.message,"error");b.disabled=false;return}say("Order confirmed and stock adjusted.","ok");await loadProducts()});
 activeBody.querySelectorAll("[data-decline]").forEach(b=>b.onclick=async()=>{if(!confirm("Decline this order?"))return;b.disabled=true;const {error}=await db.from("orders").update({status:"declined"}).eq("id",b.dataset.decline).eq("status","new");if(error){say("Decline failed: "+error.message,"error");b.disabled=false;return}say("Order declined.","ok");await loadOrders()});
 activeBody.querySelectorAll("[data-paid]").forEach(b=>b.onclick=async()=>{const method=b.dataset.cod==="1"?"Cash":(prompt("Payment method received: Cash / KPay / WavePay / Bank Transfer","KPay")||"");if(!["Cash","KPay","WavePay","Bank Transfer"].includes(method)){say("Choose a valid payment method.","error");return}if(!confirm("Confirm money received and add it to Cashbook?"))return;b.disabled=true;const {error}=await db.from("orders").update({payment_status:"paid",paid_method:method,delivery_status:b.dataset.cod==="1"?"delivered":"pending"}).eq("id",b.dataset.paid).eq("payment_status","unpaid");if(error){say("Payment update failed: "+error.message,"error");b.disabled=false;return}say("Payment received and added to Cashbook.","ok");await loadOrders();await loadCashbook()});
 activeBody.querySelectorAll("[data-complete]").forEach(b=>b.onclick=async()=>{if(!confirm("Move this order to Completed?"))return;b.disabled=true;const {error}=await db.from("orders").update({status:"completed"}).eq("id",b.dataset.complete).eq("status","confirmed");if(error){say("Could not complete order: "+error.message,"error");b.disabled=false;return}say("Order moved to Completed.","ok");await loadOrders()});
}

let posCart=[];
const posMoney=n=>Number(n||0).toLocaleString("en-US")+" Ks";
function renderPosProducts(){
 const q=($("posSearch").value||"").trim().toLowerCase();
 const found=products.filter(p=>p.active&&Number(p.stock)>0&&[p.name,p.item_code,p.brand].some(v=>String(v||"").toLowerCase().includes(q)));
 $("posProducts").innerHTML=found.map(p=>'<button type="button" class="pos-product" data-pos-add="'+p.id+'"><b>'+escapeHtml(p.name)+'</b><small>'+escapeHtml(p.item_code)+' · Stock '+Number(p.stock)+'</small><strong>'+posMoney(p.price)+'</strong></button>').join("")||'<p class="muted">No available products found.</p>';
 $("posProducts").querySelectorAll("[data-pos-add]").forEach(b=>b.onclick=()=>{const p=products.find(x=>x.id===b.dataset.posAdd);const item=posCart.find(x=>x.id===p.id);if(item){if(item.qty>=p.stock){say("Not enough stock.","error");return}item.qty++}else posCart.push({id:p.id,name:p.name,item_code:p.item_code,price:Number(p.price),qty:1,stock:Number(p.stock)});renderPosCart()});
}
function renderPosCart(){
 $("posCart").innerHTML=posCart.map(x=>'<div class="pos-line"><div><b>'+escapeHtml(x.name)+'</b><small>'+escapeHtml(x.item_code)+'</small><strong>'+posMoney(x.price*x.qty)+'</strong></div><div class="pos-qty"><button type="button" data-pos-minus="'+x.id+'">−</button><span>'+x.qty+'</span><button type="button" data-pos-plus="'+x.id+'">+</button><button type="button" class="danger" data-pos-remove="'+x.id+'">×</button></div></div>').join("")||'<p class="muted">No items yet.</p>';
 const subtotal=posCart.reduce((s,x)=>s+x.price*x.qty,0),discount=Math.max(0,Number($("posDiscount").value)||0);
 $("posTotal").textContent=posMoney(Math.max(0,subtotal-discount));$("posComplete").disabled=!posCart.length||discount>subtotal;
 $("posCart").querySelectorAll("[data-pos-minus]").forEach(b=>b.onclick=()=>{const x=posCart.find(i=>i.id===b.dataset.posMinus);x.qty--;if(x.qty<1)posCart=posCart.filter(i=>i.id!==x.id);renderPosCart()});
 $("posCart").querySelectorAll("[data-pos-plus]").forEach(b=>b.onclick=()=>{const x=posCart.find(i=>i.id===b.dataset.posPlus);if(x.qty<x.stock)x.qty++;else say("Not enough stock.","error");renderPosCart()});
 $("posCart").querySelectorAll("[data-pos-remove]").forEach(b=>b.onclick=()=>{posCart=posCart.filter(i=>i.id!==b.dataset.posRemove);renderPosCart()});
}
async function completePosSale(){
 if(!posCart.length)return;
 const btn=$("posComplete");btn.disabled=true;say("Completing POS sale…");
 const snapshot=posCart.map(x=>({...x})),discount=Math.max(0,Number($("posDiscount").value)||0),payment=$("posPayment").value;
 try{
  const {data:saleId,error}=await db.rpc("create_techx_pos_sale",{p_items:snapshot.map(x=>({product_id:x.id,quantity:x.qty})),p_payment_method:payment,p_discount:discount});
  if(error)throw error;
  const {data:sale,error:saleError}=await db.from("pos_sales").select("*").eq("id",saleId).single();if(saleError)throw saleError;
  const {data:items,error:itemError}=await db.from("pos_sale_items").select("*").eq("sale_id",saleId);if(itemError)throw itemError;
  posCart=[];$("posDiscount").value="0";renderPosCart();await loadProducts();
  printPosReceipt(sale,items||[]);
  say("Sale completed. Stock updated and receipt ready.","ok");
 }catch(e){console.error(e);say("POS sale failed: "+e.message,"error")}
 finally{btn.disabled=!posCart.length}
}
function printPosReceipt(sale,items){
 const rows=items.map(x=>'<tr><td>'+escapeHtml(x.product_name)+'<br><small>'+escapeHtml(x.item_code)+' × '+x.quantity+'</small></td><td>'+posMoney(x.line_total)+'</td></tr>').join("");
 const receipt='<html><head><title>TECH X Receipt</title><style>body{font:14px Arial;color:#111;margin:24px}h2,p{text-align:center;margin:5px}table{width:100%;border-collapse:collapse;margin-top:18px}td{padding:7px 0;border-bottom:1px dashed #aaa}.right{text-align:right}.total{font-size:18px;font-weight:bold}@media print{@page{margin:8mm}}</style></head><body><h2>TECH X</h2><p>SALES RECEIPT</p><p>Receipt #'+sale.receipt_no+'</p><p>'+new Date(sale.created_at).toLocaleString()+'</p><hr><table>'+rows+'</table><p class="right">Subtotal: '+posMoney(sale.subtotal)+'</p><p class="right">Discount: '+posMoney(sale.discount)+'</p><p class="right total">TOTAL: '+posMoney(sale.total)+'</p><p>Payment: '+escapeHtml(sale.payment_method)+'</p><hr><p>Thank you for shopping with TECH X!</p><script>window.onload=()=>window.print()<\/script></body></html>';
 const w=window.open("","_blank","width=480,height=720");if(w){w.document.write(receipt);w.document.close()}else say("Sale saved. Allow pop-ups to print the receipt.","error");
}
$("posSearch").addEventListener("input",renderPosProducts);
$("posDiscount").addEventListener("input",renderPosCart);
$("posComplete").addEventListener("click",completePosSale);

async function loadTodayPosSales(){
 const start=new Date();start.setHours(0,0,0,0);
 const {data,error}=await db.from("pos_sales").select("total").gte("created_at",start.toISOString());
 if(error){$("todaySales").textContent="—";return}
 $("todaySales").textContent=posMoney((data||[]).reduce((s,x)=>s+Number(x.total||0),0));
}

function cashDateValue(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
const cashFmt=n=>Number(n||0).toLocaleString("en-US")+" Ks";
async function loadCashbook(){
 const date=$("cashDate")?.value;if(!date)return;
 const [openingRes,entryRes]=await Promise.all([db.from("cashbook_openings").select("*").eq("business_date",date),db.from("cashbook_entries").select("*").eq("business_date",date).order("created_at",{ascending:false})]);
 if(openingRes.error||entryRes.error){$("cashSummary").innerHTML="<p class=\"muted\">Cashbook SQL ကို Supabase မှာ run လုပ်ပြီးမှ အသုံးပြုနိုင်ပါမယ်။</p>";return}
 const openings=openingRes.data||[],entries=entryRes.data||[],methods=["Cash","KPay","WavePay","Bank Transfer"];
 const metrics=methods.map(method=>{const opening=Number(openings.find(x=>x.payment_method===method)?.opening_amount||0);const incoming=entries.filter(x=>x.payment_method===method&&x.direction==="in").reduce((s,x)=>s+Number(x.amount),0);const outgoing=entries.filter(x=>x.payment_method===method&&x.direction==="out").reduce((s,x)=>s+Number(x.amount),0);return {method,opening,incoming,outgoing,closing:opening+incoming-outgoing}});
 $("cashSummary").innerHTML=metrics.map(x=>"<div class=\"cash-metric\"><small>"+x.method+"</small><b>"+cashFmt(x.closing)+"</b><small>Open "+cashFmt(x.opening)+" · In "+cashFmt(x.incoming)+" · Out "+cashFmt(x.outgoing)+"</small></div>").join("")+"<div class=\"cash-metric\"><small>ALL CHANNELS · CLOSING</small><b>"+cashFmt(metrics.reduce((s,x)=>s+x.closing,0))+"</b><small>Opening + In − Out</small></div>";
 $("cashRows").innerHTML=entries.map(x=>"<tr><td>"+new Date(x.created_at).toLocaleTimeString()+"</td><td><b>"+escapeHtml(x.description)+"</b><br><small>"+escapeHtml(x.entry_type)+"</small></td><td>"+escapeHtml(x.payment_method)+"</td><td>"+(x.direction==="in"?cashFmt(x.amount):"—")+"</td><td>"+(x.direction==="out"?cashFmt(x.amount):"—")+"</td></tr>").join("")||"<tr><td colspan=\"5\" class=\"muted\">No entries for this date.</td></tr>";
 const chosen=metrics.find(x=>x.method===$("openingMethod").value);$("openingAmount").value=chosen?.opening||0;
}
$("cashDate").value=cashDateValue();
$("cashRefresh").addEventListener("click",loadCashbook);
$("cashDate").addEventListener("change",loadCashbook);
$("openingMethod").addEventListener("change",loadCashbook);
$("openingForm").addEventListener("submit",async e=>{e.preventDefault();const {error}=await db.from("cashbook_openings").upsert({business_date:$("cashDate").value,payment_method:$("openingMethod").value,opening_amount:Number($("openingAmount").value),note:$("openingNote").value.trim()},{onConflict:"business_date,payment_method"});if(error){say("Opening balance save failed: "+error.message,"error");return}say("Opening balance saved.","ok");await loadCashbook()});
$("cashEntryForm").addEventListener("submit",async e=>{e.preventDefault();const type=$("cashEntryType").value;const {error}=await db.from("cashbook_entries").insert({business_date:$("cashDate").value,direction:type==="expense"?"out":"in",entry_type:type,payment_method:$("cashEntryMethod").value,amount:Number($("cashEntryAmount").value),description:$("cashEntryDescription").value.trim()});if(error){say("Cashbook entry failed: "+error.message,"error");return}e.target.reset();say("Cashbook entry saved.","ok");await loadCashbook()});
