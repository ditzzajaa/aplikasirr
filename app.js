// Firebase configuration supplied for Aplikasir.
const firebaseConfig = {
  apiKey: "AIzaSyACXktNShLTLFv7eYbannlZ9KJJ4UIurNo",
  authDomain: "cell-bcba7.firebaseapp.com",
  databaseURL: "https://cell-bcba7-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "cell-bcba7",
  storageBucket: "cell-bcba7.firebasestorage.app",
  messagingSenderId: "334717028640",
  appId: "1:334717028640:web:5c5fd020591b1f28b5af45",
  measurementId: "G-2NYRJ6HQ6W"
};
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.database();
const functions = firebase.app().functions("europe-west1");
const $ = id => document.getElementById(id);
const rupiah = n => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0);
const usernameEmail = username => `${String(username).trim().toLowerCase()}@raja-bunga.local`;
let currentUser=null, profile=null, products={}, members={}, transactions={}, cart={};
let listenersAttached=false;

function showError(id,msg){$(id).textContent=msg||""}
function safeText(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function localDateKey(ts=Date.now()){const d=new Date(ts);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function clockTick(){const d=new Date();$("clock").textContent=new Intl.DateTimeFormat("id-ID",{timeZone:"Asia/Jakarta",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(d)+" WIB";$("todayLabel").textContent=new Intl.DateTimeFormat("id-ID",{timeZone:"Asia/Jakarta",dateStyle:"full"}).format(d)}
setInterval(clockTick,1000);clockTick();

$("themeToggle").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("aplikasir-theme",document.body.classList.contains("dark")?"dark":"light");$("themeToggle").textContent=document.body.classList.contains("dark")?"☀":"☾"});
if(localStorage.getItem("aplikasir-theme")==="dark"){document.body.classList.add("dark");$("themeToggle").textContent="☀"}

$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();showError("loginError","");
  const username=$("loginUsername").value.trim(),password=$("loginPassword").value;
  if(!/^[A-Za-z0-9._-]{3,24}$/.test(username)){showError("loginError","Format username tidak valid.");return}
  try{await auth.signInWithEmailAndPassword(usernameEmail(username),password)}
  catch(err){showError("loginError",err.code==="auth/invalid-credential"||err.code==="auth/user-not-found"?"Username atau password salah.":err.message)}
});
auth.onAuthStateChanged(async user=>{
  currentUser=user;
  if(!user){profile=null;$("appView").classList.add("hidden");$("loginView").classList.remove("hidden");return}
  try{
    const snap=await db.ref("users/"+user.uid).once("value");profile=snap.val();
    if(!profile||!["admin","member"].includes(profile.role)){await auth.signOut();showError("loginError","Akun belum memiliki profil akses. Hubungi Admin.");return}
    $("loginView").classList.add("hidden");$("appView").classList.remove("hidden");
    $("currentName").textContent=profile.name||profile.username;$("currentRole").textContent=profile.role==="admin"?"Administrator":"Member / Kasir";$("avatar").textContent=(profile.name||profile.username||"A").charAt(0).toUpperCase();
    document.querySelectorAll(".admin-only").forEach(el=>el.classList.toggle("hidden",profile.role!=="admin"));
    document.querySelector('[data-page="members"]').classList.toggle("hidden",profile.role!=="admin");
    if(profile.role!=="admin" && $("page-members").classList.contains("active"))navigate("pos");
    attachDataListeners();
  }catch(err){console.error(err);await auth.signOut();showError("loginError","Gagal memuat profil akun.")}
});
$("logoutBtn").addEventListener("click",()=>auth.signOut());

function attachDataListeners(){
  if(listenersAttached)return;listenersAttached=true;
  db.ref("products").on("value",s=>{products=s.val()||{};renderProducts();renderDashboard()});
  const transactionQuery = profile.role==="admin"
    ? db.ref("transactions").limitToLast(150)
    : db.ref("transactions").orderByChild("cashierUid").equalTo(currentUser.uid).limitToLast(150);
  transactionQuery.on("value",s=>{transactions=s.val()||{};renderDashboard();renderHistory();renderRecent()});
  if(profile.role==="admin")db.ref("users").on("value",s=>{members=s.val()||{};renderMembers()});
}
document.querySelectorAll(".nav-btn").forEach(btn=>btn.addEventListener("click",()=>navigate(btn.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(btn=>btn.addEventListener("click",()=>navigate(btn.dataset.goto)));
function navigate(page){if(page==="members"&&profile?.role!=="admin")return;document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));$("page-"+page).classList.add("active");document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.page===page));if(page==="pos")renderPosProducts();}

function renderProducts(){
  const list=Object.entries(products).filter(([,p])=>p&&p.active!==false);
  $("productCount").textContent=list.length+" produk";
  const makeCard=([id,p],admin=false)=>`<article class="product-card" ${admin?'':'data-add="'+safeText(id)+'"'}>${p.image?`<img src="${safeText(p.image)}" alt="${safeText(p.name)}" loading="lazy" onerror="this.style.display='none'">`:`<div style="height:125px;background:var(--blue-soft);display:grid;place-items:center;color:var(--blue-dark);font-size:30px">❀</div>`}<div class="product-info"><b>${safeText(p.name)}</b><p>${safeText(p.description||"")}</p><div class="price">${rupiah(p.price)}</div>${admin&&profile?.role==="admin"?`<div class="product-admin-actions"><button class="mini-btn" data-edit="${safeText(id)}">Edit</button><button class="mini-btn danger" data-delete="${safeText(id)}">Hapus</button></div>`:""}</div></article>`;
  $("posProducts").innerHTML=list.length?list.map(x=>makeCard(x)).join():'<div class="empty">Belum ada produk. Admin dapat menambahkan produk.</div>';
  $("manageProducts").innerHTML=list.length?list.map(x=>makeCard(x,true)).join():'<div class="empty">Belum ada produk.</div>';
  renderPosProducts();
}
function renderPosProducts(){const q=$("productSearch").value.toLowerCase();$("posProducts").querySelectorAll(".product-card").forEach(card=>{const id=card.dataset.add,p=products[id];card.classList.toggle("hidden",!p||!p.name.toLowerCase().includes(q))})}
$("productSearch").addEventListener("input",renderPosProducts);
$("posProducts").addEventListener("click",e=>{const card=e.target.closest("[data-add]");if(!card)return;const id=card.dataset.add;if(!products[id])return;cart[id]=(cart[id]||0)+1;renderCart()});
$("manageProducts").addEventListener("click",e=>{const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit)openProductEdit(edit.dataset.edit);if(del)deleteProduct(del.dataset.delete)});
function renderCart(){
  const entries=Object.entries(cart).filter(([id,q])=>q>0&&products[id]);const count=entries.reduce((a,[,q])=>a+q,0),total=entries.reduce((a,[id,q])=>a+Number(products[id].price||0)*q,0);
  $("cartCount").textContent=count;$("cartSubtotal").textContent=rupiah(total);$("cartTotal").textContent=rupiah(total);$("checkoutBtn").disabled=!count;
  $("cartItems").innerHTML=entries.length?entries.map(([id,q])=>`<div class="cart-row"><div><b>${safeText(products[id].name)}</b><small>${rupiah(products[id].price)} / item</small><div class="qty"><button data-qty="${safeText(id)}" data-delta="-1" aria-label="Kurangi">−</button><span>${q}</span><button data-qty="${safeText(id)}" data-delta="1" aria-label="Tambah">+</button></div></div><div class="cart-row-price">${rupiah(Number(products[id].price)*q)}</div></div>`).join(""):'<div class="empty">Keranjang masih kosong.</div>';
}
$("cartItems").addEventListener("click",e=>{const b=e.target.closest("[data-qty]");if(!b)return;const id=b.dataset.qty;cart[id]=(cart[id]||0)+Number(b.dataset.delta);if(cart[id]<=0)delete cart[id];renderCart()});
$("clearCart").addEventListener("click",()=>{cart={};renderCart()});
$("checkoutBtn").addEventListener("click",()=>{if(!Object.keys(cart).length)return;$("paymentTotal").textContent=rupiah(cartTotal());$("cashReceived").value="";showError("paymentError","");updatePaymentMode();$("paymentDialog").showModal()});
function cartTotal(){return Object.entries(cart).reduce((sum,[id,q])=>sum+(Number(products[id]?.price)||0)*q,0)}
$("paymentMethod").addEventListener("change",updatePaymentMode);
function updatePaymentMode(){const cash=$("paymentMethod").value==="cash";$("cashFields").classList.toggle("hidden",!cash);$("qrisFields").classList.toggle("hidden",cash)}
$("cashReceived").addEventListener("input",()=>{$("cashChange").textContent=rupiah(Math.max(0,Number($("cashReceived").value||0)-cartTotal()))});

$("paymentForm").addEventListener("submit",async e=>{
  e.preventDefault();showError("paymentError","");const total=cartTotal(),method=$("paymentMethod").value,received=Number($("cashReceived").value||0);
  if(method==="cash"&&received<total){showError("paymentError","Uang diterima belum mencukupi.");return}
  const items=Object.entries(cart).filter(([id,q])=>q>0&&products[id]).map(([id,q])=>({productId:id,name:products[id].name,price:Number(products[id].price),quantity:q,subtotal:Number(products[id].price)*q}));
  if(!items.length){showError("paymentError","Keranjang kosong.");return}
  const transaction={invoice:"RBA-"+Date.now(),cashierUid:currentUser.uid,cashierName:profile.name||profile.username,items,total,method,received:method==="cash"?received:null,change:method==="cash"?received-total:null,createdAt:firebase.database.ServerValue.TIMESTAMP};
  try{
    const ref=db.ref("transactions").push();await ref.set(transaction);cart={};renderCart();$("paymentDialog").close();showReceipt({...transaction,id:ref.key,createdAt:Date.now()});
  }catch(err){showError("paymentError","Transaksi gagal disimpan: "+err.message)}
});
function showReceipt(t){
  $("receiptContent").innerHTML=`<h3>RAJA BUNGA ANGGREK</h3><div class="receipt-meta">BUKTI PEMBAYARAN<br>${safeText(t.invoice)}<br>${new Date(t.createdAt).toLocaleString("id-ID")}<br>Kasir: ${safeText(t.cashierName)}</div><hr>${t.items.map(i=>`<div class="receipt-line"><span>${safeText(i.name)} × ${i.quantity}</span><b>${rupiah(i.subtotal)}</b></div>`).join("")}<hr><div class="receipt-line"><b>TOTAL</b><b>${rupiah(t.total)}</b></div><div class="receipt-line"><span>Metode</span><b>${t.method==="cash"?"Cash":"QRIS"}</b></div>${t.method==="cash"?`<div class="receipt-line"><span>Diterima</span><b>${rupiah(t.received)}</b></div><div class="receipt-line"><span>Kembalian</span><b>${rupiah(t.change)}</b></div>`:""}<hr><div class="receipt-meta">Terima kasih telah berbelanja.<br>RAJA BUNGA ANGGREK</div>`;
  $("receiptDialog").showModal();
}
$("printReceipt").addEventListener("click",()=>window.print());

$("addProductBtn").addEventListener("click",()=>openProductEdit(null));
function openProductEdit(id){
  if(profile?.role!=="admin")return;const p=id?products[id]:{};
  $("productForm").reset();$("editProductId").value=id||"";$("productDialogTitle").textContent=id?"Edit Produk":"Tambah Produk";
  $("productName").value=p.name||"";$("productDescription").value=p.description||"";$("productImage").value=p.image||"";$("productPrice").value=p.price??"";showError("productFormError","");$("productDialog").showModal();
}
$("productForm").addEventListener("submit",async e=>{
  e.preventDefault();if(profile?.role!=="admin")return;const id=$("editProductId").value;
  const p={name:$("productName").value.trim(),description:$("productDescription").value.trim(),image:$("productImage").value.trim(),price:Number($("productPrice").value),active:true,updatedAt:firebase.database.ServerValue.TIMESTAMP};
  if(!p.name||!Number.isFinite(p.price)||p.price<0){showError("productFormError","Nama dan harga harus valid.");return}
  try{if(id)await db.ref("products/"+id).update(p);else{p.createdAt=firebase.database.ServerValue.TIMESTAMP;await db.ref("products").push(p)}$("productDialog").close()}
  catch(err){showError("productFormError",err.message)}
});
async function deleteProduct(id){if(profile?.role!=="admin"||!confirm("Hapus produk ini?"))return;try{await db.ref("products/"+id).remove()}catch(e){alert("Gagal menghapus: "+e.message)}}

$("addMemberBtn").addEventListener("click",()=>{$("memberForm").reset();showError("memberFormError","");$("memberDialog").showModal()});
$("memberForm").addEventListener("submit",async e=>{
  e.preventDefault();if(profile?.role!=="admin")return;showError("memberFormError","");
  const username=$("memberUsername").value.trim().toLowerCase(),name=$("memberName").value.trim(),password=$("memberPassword").value;
  if(!/^[a-z0-9._-]{3,24}$/.test(username)){showError("memberFormError","Username 3–24 karakter: huruf, angka, titik, garis, atau underscore.");return}
  try{const createMember=functions.httpsCallable("createMember");await createMember({username,name,password});$("memberDialog").close();alert("Akun member berhasil dibuat. Berikan username dan password kepada member.")}
  catch(err){showError("memberFormError",err.message||"Gagal membuat akun.")}
});
function renderMembers(){
  if(profile?.role!=="admin")return;const rows=Object.entries(members).filter(([,u])=>u&&u.role==="member");
  $("membersTable").innerHTML=rows.length?`<table class="data-table"><thead><tr><th>Nama</th><th>Username</th><th>Status</th><th>Dibuat</th></tr></thead><tbody>${rows.map(([uid,u])=>`<tr><td><b>${safeText(u.name||"-")}</b></td><td>${safeText(u.username||"-")}</td><td><span class="badge">Member</span></td><td>${u.createdAt?new Date(u.createdAt).toLocaleDateString("id-ID"):"—"}</td></tr>`).join("")}</tbody></table>`:'<div class="empty">Belum ada akun member.</div>';
}
function sortedTransactions(){return Object.entries(transactions).map(([id,t])=>({...t,id})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))}
function renderDashboard(){
  const pCount=Object.values(products).filter(p=>p&&p.active!==false).length;const today=localDateKey();const todays=sortedTransactions().filter(t=>localDateKey(t.createdAt||0)===today);
  $("statProducts").textContent=pCount;$("statTransactions").textContent=todays.length;$("statSales").textContent=rupiah(todays.reduce((s,t)=>s+Number(t.total||0),0));
}
function transactionRows(list){return list.length?`<table class="data-table"><thead><tr><th>Invoice</th><th>Kasir</th><th>Total</th><th>Metode</th><th>Waktu</th></tr></thead><tbody>${list.map(t=>`<tr><td><b>${safeText(t.invoice||t.id)}</b></td><td>${safeText(t.cashierName||"-")}</td><td><b>${rupiah(t.total)}</b></td><td><span class="badge">${t.method==="cash"?"Cash":"QRIS"}</span></td><td>${t.createdAt?new Date(t.createdAt).toLocaleString("id-ID"):"—"}</td></tr>`).join("")}</tbody></table>`:'<div class="empty">Belum ada transaksi.</div>'}
function renderRecent(){$("recentTransactions").innerHTML=transactionRows(sortedTransactions().slice(0,5))}
function renderHistory(){const q=$("historySearch").value.toLowerCase();$("historyTable").innerHTML=transactionRows(sortedTransactions().filter(t=>(t.invoice||"").toLowerCase().includes(q)||(t.cashierName||"").toLowerCase().includes(q)))}
$("historySearch").addEventListener("input",renderHistory);
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.close).close()));
renderCart();