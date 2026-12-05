const API = "/api";
const token = () => localStorage.getItem("shopeasy_token");
const currentUser = () => { try { return JSON.parse(localStorage.getItem("shopeasy_user") || "null"); } catch { return null; } };
const money = n => "₹" + Number(n || 0).toLocaleString("en-IN");
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));
async function api(url, options = {}) {
  const headers = { ...(options.body ? { "Content-Type":"application/json" } : {}), ...(token() ? { Authorization:`Bearer ${token()}` } : {}), ...(options.headers || {}) };
  const response = await fetch(API + url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}
function showMessage(element, text, error = false) { if (!element) return; element.textContent = text; element.classList.remove("hidden","error"); if (error) element.classList.add("error"); }
function setupHeader() {
  const user = currentUser();
  const authActions = document.getElementById("authActions");
  const userActions = document.getElementById("userActions");
  if (authActions && userActions) {
    authActions.classList.toggle("hidden", !!user);
    userActions.classList.toggle("hidden", !user);
    const welcome = document.getElementById("welcomeUser");
    if (welcome && user) welcome.textContent = `Hi, ${user.name.split(" ")[0]}`;
  }
  const adminLink = document.getElementById("adminLink");
  if (adminLink) adminLink.classList.toggle("hidden", user?.role !== "admin");
  document.querySelectorAll("#logoutBtn").forEach(btn => btn.addEventListener("click", () => {
    localStorage.removeItem("shopeasy_token"); localStorage.removeItem("shopeasy_user"); location.href = "index.html";
  }));
  updateCartCount();
}
async function updateCartCount() {
  const el = document.getElementById("cartCount"); if (!el) return;
  if (!token() || currentUser()?.role !== "customer") { el.textContent = "0"; return; }
  try { const data = await api("/cart"); el.textContent = data.items.reduce((sum, item) => sum + item.quantity, 0); } catch { el.textContent = "0"; }
}
document.addEventListener("DOMContentLoaded", setupHeader);

let currentPage = 1;
async function loadCategories() {
  const data = await api("/categories");
  const select = document.getElementById("categoryFilter");
  if (select) select.innerHTML = '<option value="">All categories</option>' + data.categories.map(c => `<option value="${c.id}">${escapeHTML(c.name)}</option>`).join("");
}
async function loadProducts(page = 1) {
  currentPage = page;
  const grid = document.getElementById("productGrid");
  if (!grid) return;
  grid.innerHTML = '<div class="loading">Loading products...</div>';
  const search = document.getElementById("searchInput")?.value.trim() || "";
  const category = document.getElementById("categoryFilter")?.value || "";
  const sort = document.getElementById("sortFilter")?.value || "";
  try {
    const qs = new URLSearchParams({ page, limit: 8, search, category, sort });
    const data = await api("/products?" + qs);
    document.getElementById("resultCount").textContent = `${data.total} product${data.total === 1 ? "" : "s"}`;
    grid.innerHTML = data.products.length ? data.products.map(p => `
      <article class="product-card">
        <a href="product.html?id=${p.id}" class="product-image">${p.image_url ? `<img src="${escapeHTML(p.image_url)}" alt="${escapeHTML(p.name)}" onerror="this.style.display='none';this.parentElement.insertAdjacentHTML('beforeend','<span class=&quot;fallback&quot;>🛍️</span>')">` : '<span class="fallback">🛍️</span>'}
          <span class="stock-pill">${p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}</span></a>
        <div class="product-info"><span class="product-category">${escapeHTML(p.category_name || "General")}</span><h3><a href="product.html?id=${p.id}">${escapeHTML(p.name)}</a></h3><p class="product-description">${escapeHTML(p.description)}</p>
        <div class="product-bottom"><span class="price">${money(p.price)}</span><button class="button add-btn" data-add="${p.id}" ${p.stock < 1 ? "disabled" : ""}>${p.stock < 1 ? "Sold out" : "Add +"}</button></div></div>
      </article>`).join("") : '<div class="empty-state">No products found. Try another search.</div>';
    document.getElementById("pagination").innerHTML = Array.from({length:data.pages},(_,i)=>`<button class="${i+1===data.page?'active':''}" data-page="${i+1}">${i+1}</button>`).join("");
  } catch (err) { grid.innerHTML = `<div class="empty-state">${escapeHTML(err.message)}</div>`; }
}
document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("productGrid")) return;
  loadCategories().then(() => loadProducts()).catch(e => showMessage(document.getElementById("message"), e.message, true));
  let timer;
  document.getElementById("searchInput").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => loadProducts(1), 250); });
  document.getElementById("categoryFilter").addEventListener("change", () => loadProducts(1));
  document.getElementById("sortFilter").addEventListener("change", () => loadProducts(1));
  document.getElementById("pagination").addEventListener("click", e => { const b = e.target.closest("[data-page]"); if (b) { loadProducts(Number(b.dataset.page)); document.getElementById("products").scrollIntoView({behavior:"smooth"}); } });
  document.getElementById("productGrid").addEventListener("click", async e => {
    const b = e.target.closest("[data-add]"); if (!b) return;
    if (!token() || currentUser()?.role !== "customer") { location.href = "login.html"; return; }
    b.disabled = true;
    try { await api("/cart", { method:"POST", body:JSON.stringify({productId:Number(b.dataset.add),quantity:1}) }); b.textContent = "Added ✓"; updateCartCount(); setTimeout(() => { b.textContent="Add +"; b.disabled=false; }, 1000); }
    catch (err) { alert(err.message); b.disabled=false; }
  });
});
