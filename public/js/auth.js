const API_AUTH = "/api";
const formMessage = document.getElementById("formMessage");
function showAuthMessage(text,error=false){formMessage.textContent=text;formMessage.classList.remove("hidden","error");if(error)formMessage.classList.add("error");}
async function submitAuth(form, endpoint) {
  const button = form.querySelector('button[type="submit"]'); button.disabled = true; button.textContent = "Please wait...";
  const body = Object.fromEntries(new FormData(form).entries());
  try {
    const res = await fetch(API_AUTH + endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const data = await res.json();
    if(!res.ok) throw new Error(data.error || "Unable to continue.");
    localStorage.setItem("shopeasy_token",data.token);localStorage.setItem("shopeasy_user",JSON.stringify(data.user));
    location.href = data.user.role === "admin" ? "admin.html" : "index.html";
  } catch(e) { showAuthMessage(e.message,true); }
  finally { button.disabled=false;button.textContent=endpoint.includes("login")?"Log in":"Create account"; }
}
document.getElementById("loginForm")?.addEventListener("submit",e=>{e.preventDefault();submitAuth(e.currentTarget,"/auth/login");});
document.getElementById("registerForm")?.addEventListener("submit",e=>{e.preventDefault();submitAuth(e.currentTarget,"/auth/register");});
