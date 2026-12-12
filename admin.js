import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const url=window.TECHX_SUPABASE_URL, anon=window.TECHX_SUPABASE_ANON_KEY;
const ready=url&&!url.startsWith("YOUR_")&&anon&&!anon.startsWith("YOUR_");
const $=id=>document.getElementById(id);
const loginBox=$("loginBox"), app=$("app"), notice=$("notice"), form=$("productForm");
let db, editing=null, products=[];
function say(t,kind=""){notice.textContent=t;notice.className="status "+kind;}
if(!ready){say("Supabase setup မပြီးသေးပါ။ supabase-config.js ထဲတွင် Project URL နှင့် Publishable/anon key ထည့်ပါ။","error");}
else {db=createClient(url,anon);db.auth.getSession().then(({data})=>showSession(data.session));}
async function showSession(session){loginBox.classList.toggle("hidden",!!session);app.classList.toggle("hidden",!session);if(session)loadProducts();}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();say("Logging in…");const {data,error}=await db.auth.signInWithPassword({email:$("email").value,password:$("password").value});if(error)say(error.message,"error");else showSession(data.session);});
$("logout").addEventListener("click",async()=>{await db.auth.signOut();showSession(null);});
$("newProduct").addEventListener("click",()=>resetForm());
$("cancelEdit").addEventListener("click",()=>resetForm());
form.addEventListener("submit",async e=>{e.preventDefault();if(!db)return;say("Saving product…");try{
 const files=[...$("images").files];let imageUrls=editing?.image_urls||[];
 for(const file of files){const path=Date.now()+"-"+Math.random().toString(36).slice(2)+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");const {error}=await db.storage.from("product-images").upload(path,file,{upsert:false,contentType:file.type});if(error)throw error;const {data}=db.storage.from("product-images").getPublicUrl(path);imageUrls.push(data.publicUrl);}
 const p={item_code:$("item_code").value.trim(),name:$("name").value.trim(),category:$("category").value,brand:$("brand").value.trim(),condition:$("condition").value,price:Number($("price").value),old_price:$("old_price").value?Number($("old_price").value):null,stock:Number($("stock").value),description:$("description").value.trim(),image_urls:imageUrls,active:$("active").checked,updated_at:new Date().toISOString()};
 const q=editing?db.from("products").update(p).eq("id",editing.id):db.from("products").insert(p);
 const {error}=await q;if(error)throw error;say("Product saved successfully.","ok");resetForm();loadProducts();
 }catch(err){say(err.message||"Save failed","error");}});
$("search").addEventListener("input",renderRows);
async function loadProducts(){say("Loading products…");const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});if(error){say(error.message,"error");return;}products=data||[];$("totalCount").textContent=products.length;$("stockCount").textContent=products.reduce((n,p)=>n+Number(p.stock||0),0);renderRows();say("Product list updated.","ok");}
function renderRows(){const q=$("search").value.toLowerCase();const rows=products.filter(p=>(p.name+" "+p.item_code+" "+p.category).toLowerCase().includes(q));$("rows").innerHTML=rows.map(p=>`<tr><td><b>${esc(p.name)}</b><br><small>${esc(p.item_code)}</small></td><td>${Number(p.price).toLocaleString()} Ks</td><td>${p.stock}</td><td>${p.active?"Visible":"Hidden"}</td><td><div class="actions"><button class="secondary" data-edit="${p.id}">Edit</button><button class="danger" data-del="${p.id}">Delete</button></div></td></tr>`).join("")||'<tr><td colspan="5" class="muted">No products found.</td></tr>';
 $("rows").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editProduct(b.dataset.edit));$("rows").querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>deleteProduct(b.dataset.del));}
function editProduct(id){const p=products.find(x=>x.id===id);if(!p)return;editing=p;for(const k of ["item_code","name","category","brand","condition","price","old_price","stock","description"])$(k).value=p[k]??"";$("active").checked=p.active;$("images").value="";$("formTitle").textContent="Edit Product";$("cancelEdit").classList.remove("hidden");window.scrollTo({top:0,behavior:"smooth"});}
async function deleteProduct(id){const p=products.find(x=>x.id===id);if(!p||!confirm("Delete "+p.name+"?"))return;const {error}=await db.from("products").delete().eq("id",id);if(error)say(error.message,"error");else{say("Product deleted.","ok");loadProducts();}}
function resetForm(){editing=null;form.reset();$("active").checked=true;$("formTitle").textContent="Add Product";$("cancelEdit").classList.add("hidden");}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
