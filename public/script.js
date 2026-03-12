async function addItem(){
    const name=document.getElementById("itemName").value.trim();
    const price=Number(document.getElementById("itemPrice").value);
    const stock=Number(document.getElementById("itemStock").value);
    if(!name||isNaN(price)||isNaN(stock)){alert("Nama, harga, stock harus valid!");return;}
    const res=await fetch("/admin/addItem",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,price,stock})}).then(r=>r.json());
    alert(res.message||res.error);
}

async function deleteItem(){
    const name=document.getElementById("itemName").value.trim();
    if(!name){alert("Masukkan nama barang!");return;}
    if(!confirm(`Yakin hapus "${name}"?`)) return;
    const res=await fetch("/admin/deleteItem",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name})}).then(r=>r.json());
    alert(res.message||res.error);
}

async function addUser(){
    const username=document.getElementById("userName").value.trim();
    const password=document.getElementById("userPassword").value;
    const deposit=Number(document.getElementById("userBalance").value);
    if(!username||!password||isNaN(deposit)){alert("Username, password, deposit harus valid!");return;}
    const res=await fetch("/admin/addUser",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password,role:"user",deposit})}).then(r=>r.json());
    alert(res.message||res.error);
}

async function topUp(){
    const username=document.getElementById("topupUser").value.trim();
    const amount=Number(document.getElementById("topupAmount").value);
    if(!username||isNaN(amount)){alert("Nama user dan jumlah harus valid!");return;}
    const res=await fetch("/admin/topup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,amount})}).then(r=>r.json());
    alert(res.message||res.error);
}

async function resetPassword(){
    const username=document.getElementById("resetUser").value.trim();
    const password=document.getElementById("resetPassword").value;
    if(!username||!password){alert("Username dan password baru harus valid!");return;}
    const res=await fetch("/admin/resetPassword",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})}).then(r=>r.json());
    alert(res.message||res.error);
}
