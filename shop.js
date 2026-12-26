
const $=id=>document.getElementById(id);
const grid=document.querySelector(".store-grid"),searchInput=$("productSearch"),sortSelect=$("productSort"),brandFilter=$("brandFilter"),filters=$("categoryFilters"),countLabel=$("productCount");
const db=window.supabase.createClient(window.TECHX_SUPABASE_URL,window.TECHX_SUPABASE_ANON_KEY);
const TELEGRAM="https://t.me/techxmm",TIKTOK="https://www.tiktok.com/@techxmm",VIBER="viber://chat?number=%2B959798775458";
let allProducts=[],selectedCategory="All",cart=[];
const GUEST_CART_KEY="techx-cart-guest";
function cartStorageKey(){return customerSession?.user?.id?"techx-cart-user-"+customerSession.user.id:GUEST_CART_KEY}
function saveCart(){try{localStorage.setItem(cartStorageKey(),JSON.stringify(cart))}catch(e){console.warn("Cart save failed",e)}}
function restoreCart(){try{const raw=localStorage.getItem(cartStorageKey());cart=raw?JSON.parse(raw):[];if(!Array.isArray(cart))cart=[]}catch(e){cart=[]}renderCart()}
const money=n=>Number(n||0).toLocaleString("en-US")+" Ks";
async function loadCatalogue(){try{const {data,error}=await db.from("products").select("id,item_code,name,category,brand,condition,price,old_price,stock,description,image_urls,active,created_at").eq("active",true).order("created_at",{ascending:false});if(error)throw error;allProducts=data||[];buildCategoryFilters();renderProducts()}catch(e){console.error(e);grid.innerHTML='<div class="store-loading">Product catalogue is temporarily unavailable. Please contact TECH X.</div>';countLabel.textContent="Unable to load products"}}
function buildCategoryFilters(){const cats=[...new Set(allProducts.map(p=>(p.category||"Other").trim()).filter(Boolean))].sort();filters.innerHTML=["All",...cats].map(c=>'<button type="button" class="category-chip '+(c===selectedCategory?"active":"")+'" data-category="'+esc(c)+'">'+(c==="All"?"All Products":esc(c))+"</button>").join("");filters.querySelectorAll("button").forEach(b=>b.onclick=()=>{selectedCategory=b.dataset.category;buildCategoryFilters();renderProducts()});const brands=[...new Set(allProducts.map(p=>(p.brand||"").trim()).filter(Boolean))].sort();const previous=brandFilter.value||"All";brandFilter.innerHTML='<option value="All">All brands</option>'+brands.map(b=>'<option value="'+esc(b)+'">'+esc(b)+'</option>').join("");brandFilter.value=brands.includes(previous)?previous:"All"}
function productCard(p){const img=p.image_urls?.[0],price=Number(p.price||0),stock=Number(p.stock||0),sale=Number(p.old_price||0)>price,pricePending=price<=0,availability=stock>0?"Availability needs confirmation":"Pre-order / Contact to Confirm",imageAlt=img?.startsWith("assets/catalog/")?p.name+" catalog placeholder":p.name;return '<article class="store-product '+(sale?"has-promotion":"")+'"><div class="store-image">'+(img?'<img src="'+esc(img)+'" alt="'+esc(imageAlt)+'" loading="lazy">':'<div class="store-no-image">TECH X</div>')+(sale?'<span class="store-sale-badge">SPECIAL OFFER</span>':"")+'<span class="store-stock '+(stock===0?"out":stock===1?"low":"")+'">'+(pricePending?"CONTACT TO CONFIRM":stock===0?"AVAILABILITY UNCONFIRMED":stock===1?"LOW STOCK · CONFIRM":"STOCK · CONFIRM")+'</span></div><div class="store-info"><small>'+esc(p.item_code)+' · '+esc(p.category||"Other")+'</small><h3>'+esc(p.name)+'</h3><div class="store-meta">'+esc([p.brand,p.condition].filter(Boolean).join(" · "))+'</div><p>'+esc(p.description||"")+'</p><div class="store-availability">'+availability+'</div><div class="store-price '+(sale?"promotion-price":"")+'">'+(sale?'<div class="old-price-line"><span>WAS</span><del>'+money(p.old_price)+'</del></div>':"")+'<div class="current-price-line">'+(sale?'<span>NOW</span>':"")+'<strong>'+(pricePending?"Contact for Price":money(price))+'</strong></div></div><div class="store-actions">'+(pricePending?'<a class="contact-price" href="tel:+959798775458">CONTACT FOR PRICE ↗</a>':'<button type="button" class="add-cart" data-add="'+p.id+'">ADD TO BAG</button>')+'</div></div></article>'}
function renderProducts(){let list=allProducts.filter(p=>(selectedCategory==="All"||(p.category||"Other")===selectedCategory)&&(brandFilter.value==="All"||(p.brand||"")===brandFilter.value)&&[p.name,p.item_code,p.brand,p.category,p.description].some(v=>String(v||"").toLowerCase().includes((searchInput.value||"").trim().toLowerCase())));const sort=sortSelect.value;if(sort==="price-low")list.sort((a,b)=>Number(a.price)-Number(b.price));if(sort==="price-high")list.sort((a,b)=>Number(b.price)-Number(a.price));if(sort==="name")list.sort((a,b)=>String(a.name||"").localeCompare(String(b.name||"")));countLabel.textContent=list.length+" product"+(list.length===1?"":"s")+" · price and availability must be confirmed";if(!list.length){grid.innerHTML='<div class="store-loading">'+(allProducts.length?"No products match your search.":"New products are coming soon. Please check back.")+"</div>";return}const groups=selectedCategory==="All"?[...new Set(list.map(p=>(p.category||"Other").trim()))].sort((a,b)=>a.localeCompare(b)):[selectedCategory];grid.innerHTML=groups.map((category,index)=>{const products=list.filter(p=>(p.category||"Other").trim()===category);if(!products.length)return "";return '<section class="category-group" style="--group-index:'+index+'"><header class="category-group-head"><div><span class="category-kicker">TECH X COLLECTION</span><h3>'+esc(category)+'</h3></div><span class="category-group-count">'+products.length+' ITEM'+(products.length===1?"":"S")+'</span></header><div class="category-product-grid">'+products.map(productCard).join("")+'</div></section>'}).join("");grid.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>addToCart(b.dataset.add))}
function addToCart(id){const p=allProducts.find(x=>x.id===id);if(!p)return;const item=cart.find(x=>x.id===id);if(item)item.qty++;else cart.push({id:p.id,item_code:p.item_code,name:p.name,price:Number(p.price),qty:1,stock:Number(p.stock),image_url:p.image_urls?.[0]||""});renderCart();saveCart();const button=grid.querySelector('[data-add="'+id+'"]');if(button){button.classList.add("bag-added");button.textContent="ADDED ✓";setTimeout(()=>{if(button.isConnected){button.classList.remove("bag-added");button.textContent="ADD TO BAG"}},900)}const badge=$("cartCount");if(badge){badge.classList.remove("cart-bump");void badge.offsetWidth;badge.classList.add("cart-bump");}const toast=document.createElement("div");toast.className="bag-toast";toast.textContent="✓ Added to bag";document.body.appendChild(toast);setTimeout(()=>toast.remove(),1000)}

let customerSession=null;
function setAccountMessage(message,isError=false){$("accountMessage").textContent=message;$("accountMessage").style.color=isError?"#b43d3d":"#397b2b"}

function fillProfileFields(){
 const meta=customerSession?.user?.user_metadata||{};
 $("profileName").value=meta.full_name||meta.name||"";
 $("profilePhone").value=meta.phone||"";
 $("profileLocation").value=meta.location||meta.address||"";
 $("customerName").value=meta.full_name||meta.name||"";
 $("customerPhone").value=meta.phone||"";
 $("customerAddress").value=meta.location||meta.address||"";
}
function renderAccount(){
 const signedIn=!!customerSession;
 $("accountSignedOut").hidden=signedIn;
 $("accountSignedIn").hidden=!signedIn;
 $("accountHeading").textContent=signedIn?"Your account":"Welcome back";
 $("accountIdentity").textContent=signedIn?(customerSession.user.email||"Signed in"):"";
 if(signedIn)fillProfileFields();
}
async function refreshCustomerSession(){
 const {data,error}=await db.auth.getSession();
 if(error)setAccountMessage(error.message,true);
 customerSession=data?.session||null;renderAccount();
}
$("accountOpen").addEventListener("click",()=>{$("accountModal").classList.add("open");$("accountModal").setAttribute("aria-hidden","false");setAccountMessage("")});
$("accountClose").addEventListener("click",()=>{$("accountModal").classList.remove("open");$("accountModal").setAttribute("aria-hidden","true")});
$("accountModal").addEventListener("click",e=>{if(e.target===$("accountModal")){$("accountModal").classList.remove("open");$("accountModal").setAttribute("aria-hidden","true")}});
$("emailAuthForm").addEventListener("submit",async e=>{
 e.preventDefault();const email=$("authEmail").value.trim(),password=$("authPassword").value;
 setAccountMessage("Logging in…");
 const {data,error}=await db.auth.signInWithPassword({email,password});
 if(error){setAccountMessage(error.message,true);return}
 customerSession=data.session;renderAccount();restoreCart();setAccountMessage("Login အောင်မြင်ပါပြီ။");$("authPassword").value="";
});
$("emailRegister").addEventListener("click",async()=>{
 const email=$("authEmail").value.trim(),password=$("authPassword").value;
 if(!email||password.length<6){setAccountMessage("Email ထည့်ပြီး Password အနည်းဆုံး 6 လုံးထားပေးပါ။",true);return}
 setAccountMessage("Creating account…");
 const {data,error}=await db.auth.signUp({email,password});
 if(error){setAccountMessage(error.message,true);return}
 if(data.session){customerSession=data.session;renderAccount();restoreCart();setAccountMessage("Account ဖွင့်ပြီးပါပြီ။")}
 else setAccountMessage("Account ဖွင့်ရန် အောင်မြင်ပါပြီ။ Email ထဲက confirmation link ကိုနှိပ်ပြီး Login ပြန်ဝင်ပါ။");
 $("authPassword").value="";
});
$("customerProfileForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!customerSession){$("profileMessage").textContent="အရင် Login ဝင်ပေးပါ။";return}
 const full_name=$("profileName").value.trim(),phone=$("profilePhone").value.trim(),location=$("profileLocation").value.trim();
 const save=$("saveProfile");save.disabled=true;$("profileMessage").textContent="Saving…";
 const {data,error}=await db.auth.updateUser({data:{full_name,phone,location}});
 save.disabled=false;
 if(error){$("profileMessage").textContent="မသိမ်းနိုင်ပါ: "+error.message;return}
 customerSession.user=data.user;fillProfileFields();$("profileMessage").textContent="အချက်အလက်များ သိမ်းပြီးပါပြီ။";
});
$("accountLogout").addEventListener("click",async()=>{
 const {error}=await db.auth.signOut();
 if(error){setAccountMessage(error.message,true);return}
 customerSession=null;restoreCart();renderAccount();setAccountMessage("Logout လုပ်ပြီးပါပြီ။");
});
$("accountOrders").addEventListener("click",()=>setAccountMessage("Order Tracking ကို နောက်အဆင့်မှာ ချိတ်ဆက်ပေးပါမယ်။"));
db.auth.onAuthStateChange((_event,session)=>{customerSession=session;renderAccount();restoreCart()});
refreshCustomerSession().then(restoreCart);

function renderCart(){const qty=cart.reduce((s,x)=>s+x.qty,0),total=cart.reduce((s,x)=>s+x.price*x.qty,0);const badge=$("cartCount");if(badge)badge.textContent=qty;const totalNode=$("cartTotal");if(totalNode)totalNode.textContent=money(total);const floating=$("floatingCheckout");if(floating){floating.hidden=!cart.length;$("floatingCartCount").textContent=qty}$("cartItems").innerHTML=cart.length?'<div class="bag-summary"><span>'+qty+' item(s) in your bag</span><button type="button" id="clearBag">CLEAR BAG</button></div>'+cart.map(x=>'<article class="cart-line"><div class="bag-thumb">'+(x.image_url?'<img src="'+esc(x.image_url)+'" alt="">':'<span>TECH X</span>')+'</div><div class="bag-product"><b>'+esc(x.name)+'</b><small>'+esc(x.item_code)+'</small><strong>'+money(x.price*x.qty)+'</strong><div class="qty-control"><button data-minus="'+x.id+'">−</button><span>'+x.qty+'</span><button data-plus="'+x.id+'">+</button><button class="remove-cart" data-remove="'+x.id+'">REMOVE</button></div></div></article>').join(""):'<div class="bag-empty"><span>🛍</span><h3>Your bag is empty</h3><p>Find something you love at TECH X.</p><button type="button" id="browseProducts">CONTINUE SHOPPING</button></div>';document.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>changeQty(b.dataset.minus,-1));document.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>changeQty(b.dataset.plus,1));document.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{cart=cart.filter(x=>x.id!==b.dataset.remove);renderCart();saveCart()});$("clearBag")?.addEventListener("click",()=>{cart=[];renderCart();saveCart()});$("browseProducts")?.addEventListener("click",closeCart)}
function changeQty(id,delta){const x=cart.find(i=>i.id===id);if(!x)return;x.qty+=delta;if(x.qty<1)cart=cart.filter(i=>i.id!==id);renderCart();saveCart()}
function openCart(){ $("cartDrawer").classList.add("open");$("cartShade").classList.add("open");$("cartDrawer").setAttribute("aria-hidden","false")}
function closeCart(){$("cartDrawer").classList.remove("open");$("cartShade").classList.remove("open");$("cartDrawer").setAttribute("aria-hidden","true")}
$("cartOpen")?.addEventListener("click",openCart);$("cartClose")?.addEventListener("click",closeCart);$("cartShade")?.addEventListener("click",closeCart);$("floatingCheckout")?.addEventListener("click",openCart);
$("checkoutOpen").onclick=()=>{if(!cart.length)return alert("Your bag is empty.");if(customerSession)fillProfileFields();$("checkoutModal").classList.add("open");$("checkoutModal").setAttribute("aria-hidden","false")};
function closeCheckout(){$("checkoutModal").classList.remove("open");$("checkoutModal").setAttribute("aria-hidden","true")}
$("checkoutClose").onclick=closeCheckout;
$("telegramCheckout").onclick=()=>{if(!cart.length)return;const lines=["မင်္ဂလာပါ TECH X။ Telegram မှာ Order တင်ချင်ပါတယ်။",...cart.map(x=>x.item_code+" × "+x.qty+" = "+money(x.price*x.qty)),"Total: "+money(cart.reduce((s,x)=>s+x.price*x.qty,0))];window.open(TELEGRAM+"?text="+encodeURIComponent(lines.join("\n")),"_blank")};
const paymentRadios=[...document.querySelectorAll('input[name="paymentMethod"]')];
paymentRadios.forEach(r=>r.addEventListener("change",()=>{$("onlinePaymentBox").hidden=document.querySelector('input[name="paymentMethod"]:checked').value!=="online"}));
$("paymentReceipt").addEventListener("change",()=>{const file=$("paymentReceipt").files[0];$("receiptPreview").innerHTML="";if(!file)return;if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){alert("JPG, PNG, WEBP ပုံ 5MB အထိသာ တင်နိုင်ပါတယ်။");$("paymentReceipt").value="";return}const img=document.createElement("img");img.src=URL.createObjectURL(file);img.alt="Receipt preview";img.style="max-width:160px;max-height:160px;border-radius:8px;margin-top:8px";$("receiptPreview").appendChild(img)});
$("checkoutForm").onsubmit=async e=>{e.preventDefault();if(!cart.length)return;const btn=$("placeOrder"),msg=$("checkoutMessage");btn.disabled=true;msg.textContent="Submitting order…";const paymentMethod=document.querySelector('input[name="paymentMethod"]:checked').value;const receiptFile=$("paymentReceipt").files[0];if(paymentMethod==="online"&&!receiptFile){msg.textContent="Online Payment အတွက် ငွေလွှဲပြေစာ ပုံတင်ပေးပါ။";btn.disabled=false;return}const items=cart.map(x=>({product_id:x.id,item_code:x.item_code,name:x.name,unit_price:x.price,quantity:x.qty,line_total:x.price*x.qty}));const total=items.reduce((s,x)=>s+x.line_total,0);const order={id:crypto.randomUUID(),customer_name:$("customerName").value.trim(),customer_phone:$("customerPhone").value.trim(),customer_address:$("customerAddress").value.trim(),items,total,status:"new",payment_method:paymentMethod,receipt_url:null};try{if(receiptFile){const path=order.id+"/"+crypto.randomUUID()+"-"+receiptFile.name.replace(/[^a-zA-Z0-9._-]/g,"_");const {error:uploadError}=await db.storage.from("order-receipts").upload(path,receiptFile,{upsert:false,contentType:receiptFile.type});if(uploadError)throw uploadError;order.receipt_url=db.storage.from("order-receipts").getPublicUrl(path).data.publicUrl}const {error}=await db.from("orders").insert(order);if(error)throw error;const lines=["မင်္ဂလာပါ TECH X။ Website Order အသစ်ပါ။","Order ID: "+order.id,...items.map(x=>x.item_code+" × "+x.quantity+" = "+money(x.line_total)),"Customer: "+order.customer_name,"Phone: "+order.customer_phone,"Payment: "+(paymentMethod==="cod"?"COD":"Online Payment"),"Total: "+money(total)];const tg=TELEGRAM+"?text="+encodeURIComponent(lines.join("\n"));msg.innerHTML='Order တင်ပြီးပါပြီ။ Order ID: '+esc(order.id)+'<br><a class="telegram-send" href="'+tg+'" target="_blank" rel="noopener">SEND ORDER TO TELEGRAM ↗</a>';cart=[];renderCart();saveCart();closeCheckout();closeCart();btn.disabled=false}catch(err){console.error(err);msg.textContent="Order မတင်နိုင်သေးပါ: "+(err.message||"Please try again.");btn.disabled=false}}
searchInput.addEventListener("input",renderProducts);sortSelect.addEventListener("change",renderProducts);brandFilter.addEventListener("change",renderProducts);restoreCart();renderCart();loadCatalogue();
function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
