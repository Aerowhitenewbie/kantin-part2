async function addItem() {
  const res = await fetch("/admin/addItem", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: document.getElementById("itemName").value,
      price: Number(document.getElementById("itemPrice").value),
      stock: Number(document.getElementById("itemStock").value)
    })
  }).then(r => r.json());
  alert(res.message || res.error);
}

async function addUser() {
  const res = await fetch("/admin/addUser", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: document.getElementById("userName").value,
      password: document.getElementById("userPassword").value,
      role: "user",
      deposit: Number(document.getElementById("userBalance").value)
    })
  }).then(r => r.json());
  alert(res.message || res.error);
}

async function topUp() {
  const res = await fetch("/admin/topup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: document.getElementById("topupUser").value,
      amount: Number(document.getElementById("topupAmount").value)
    })
  }).then(r => r.json());
  alert(res.message || res.error);
}

async function resetPassword() {
  const res = await fetch("/admin/resetPassword", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: document.getElementById("resetUser").value,
      password: document.getElementById("resetPassword").value
    })
  }).then(r => r.json());
  alert(res.message || res.error);
}
