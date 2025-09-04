// @ts-nocheck
import { useEffect, useState } from "react";

export default function FermaZmeuraApp() {
  // ===== Persistență per zi =====
  const azi = new Date().toISOString().slice(0, 10);
  const [dataCurenta, setDataCurenta] = useState(azi);
  const [store, setStore] = useState(() => {
    try {
      const s = localStorage.getItem("fermaZmeuraStore");
      return s ? JSON.parse(s) : {};
    } catch { return {}; }
  });
  const ziDefault = { angajati: [], lazi: [], formate: ["125g", "250g", "500g"] };
  const zi = store[dataCurenta] || ziDefault;
  const saveZi = (z) => {
    const ns = { ...store, [dataCurenta]: z };
    setStore(ns);
    localStorage.setItem("fermaZmeuraStore", JSON.stringify(ns));
  };
  useEffect(() => {
    if (!store[dataCurenta]) {
      const ns = { ...store, [dataCurenta]: { ...ziDefault } };
      setStore(ns);
      localStorage.setItem("fermaZmeuraStore", JSON.stringify(ns));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataCurenta]);

  // ===== UI state =====
  const [numeNou, setNumeNou] = useState("");
  const [matricolNou, setMatricolNou] = useState("");
  const [oraStartSelectati, setOraStartSelectati] = useState("");
  const [oraFinalSelectati, setOraFinalSelectati] = useState("");
  const [modalRaport, setModalRaport] = useState(false);
  const [modalLazi, setModalLazi] = useState(false);
  const [angajatSelectat, setAngajatSelectat] = useState(null);
  const [formatSelectat, setFormatSelectat] = useState("");
  const [cantitate, setCantitate] = useState(1);
  const [modalFormate, setModalFormate] = useState(false);
  const [formatNou, setFormatNou] = useState("");
  const [editIndex, setEditIndex] = useState(null);
  const [editValue, setEditValue] = useState("");

  // ===== Helpers =====
  const formatToKg = (f) => {
    const n = parseInt(String(f).match(/\d+/)?.[0] || "0", 10);
    return n / 1000;
  };
  const laziPerAngajat = (id) => {
    const t = {};
    zi.lazi.filter(l => l.angajatId === id).forEach(l => {
      t[l.format] = (t[l.format] || 0) + l.cantitate;
    });
    Object.keys(t).forEach(k => t[k] <= 0 && delete t[k]);
    return t;
  };
  const laziTotal = () => {
    const t = {};
    zi.lazi.forEach(l => { t[l.format] = (t[l.format] || 0) + l.cantitate; });
    Object.keys(t).forEach(k => t[k] <= 0 && delete t[k]);
    return t;
  };
  const totalKgGeneral = () => zi.lazi.reduce((a,l)=>a+formatToKg(l.format)*l.cantitate,0);
  const totalLaziGeneral = () => Object.values(laziTotal()).reduce((a,b)=>a+b,0);
  const oreLucrate = (a) => {
    if (!a.start || !a.final) return null;
    const [sh, sm] = a.start.split(":").map(Number);
    const [fh, fm] = a.final.split(":").map(Number);
    let s = new Date(0,0,0,sh,sm), f = new Date(0,0,0,fh,fm);
    if (f < s) f.setDate(f.getDate()+1);
    const d=f-s, h=Math.floor(d/3_600_000), m=Math.floor((d/60_000)%60);
    return `${h}h ${m}m`;
  };

  // ===== Angajați =====
  const adaugaAngajat = () => {
    if (!numeNou.trim() || !matricolNou.trim()) return;
    const id = Date.now();
    saveZi({ ...zi, angajati: [...zi.angajati, { id, nume: numeNou.trim(), matricol: matricolNou.trim(), start:"", final:"", selectat:false }] });
    setNumeNou(""); setMatricolNou("");
  };
  const toggleSelect = (id) => saveZi({ ...zi, angajati: zi.angajati.map(a=>a.id===id?{...a,selectat:!a.selectat}:a) });
  const selecteazaToti = () => saveZi({ ...zi, angajati: zi.angajati.map(a=>({...a,selectat:true})) });
  const deselecteazaToti = () => saveZi({ ...zi, angajati: zi.angajati.map(a=>({...a,selectat:false})) });
  const seteazaStartSelectati = () => oraStartSelectati && saveZi({ ...zi, angajati: zi.angajati.map(a=>a.selectat?{...a,start:oraStartSelectati}:a) });
  const seteazaFinalSelectati = () => oraFinalSelectati && saveZi({ ...zi, angajati: zi.angajati.map(a=>a.selectat?{...a,final:oraFinalSelectati}:a) });
  const setOra = (id, tip) => {
    const t=new Date(), h=String(t.getHours()).padStart(2,"0"), m=String(t.getMinutes()).padStart(2,"0");
    saveZi({ ...zi, angajati: zi.angajati.map(a=>a.id===id?{...a,[tip]:`${h}:${m}`}:a) });
  };
  const stergeAngajat = (id) => saveZi({ ...zi, angajati: zi.angajati.filter(a=>a.id!==id), lazi: zi.lazi.filter(l=>l.angajatId!==id) });

  // ===== Lăzi =====
  const deschideModalLazi = (id) => { setAngajatSelectat(id); setModalLazi(true); };
  const confirmaLazi = () => {
    if (!angajatSelectat || !formatSelectat || !Number.isFinite(cantitate) || cantitate===0) return;
    const idx = zi.lazi.findIndex(x=>x.angajatId===angajatSelectat && x.format===formatSelectat);
    let arr=[...zi.lazi];
    if (idx>=0){ arr[idx]={...arr[idx], cantitate: arr[idx].cantitate + cantitate}; if (arr[idx].cantitate<=0) arr=arr.filter((_,i)=>i!==idx); }
    else if (cantitate>0){ arr.push({angajatId:angajatSelectat, format:formatSelectat, cantitate}); }
    saveZi({ ...zi, lazi: arr });
    setCantitate(1);
  };
  const modificaCantitate = (id, fmt, delta) => {
    const idx = zi.lazi.findIndex(x=>x.angajatId===id && x.format===fmt);
    let arr=[...zi.lazi];
    if (idx<0){ if (delta>0) arr.push({angajatId:id, format:fmt, cantitate:delta}); }
    else { arr[idx]={...arr[idx], cantitate: arr[idx].cantitate+delta}; if (arr[idx].cantitate<=0) arr=arr.filter((_,i)=>i!==idx); }
    saveZi({ ...zi, lazi: arr });
  };

  // ===== Formate =====
  const adaugaFormat = () => {
    const f = formatNou.trim(); if (!f || zi.formate.includes(f)) return;
    saveZi({ ...zi, formate: [...zi.formate, f] }); setFormatNou("");
  };
  const incepeEditFormat = (i)=>{ setEditIndex(i); setEditValue(zi.formate[i]); };
  const salveazaFormat = ()=>{
    if (editIndex===null) return; const v=editValue.trim(); if(!v) return;
    const arr = zi.formate.map((x,i)=>i===editIndex?v:x); saveZi({ ...zi, formate: arr }); setEditIndex(null); setEditValue("");
  };
  const stergeFormat = (i)=> saveZi({ ...zi, formate: zi.formate.filter((_,idx)=>idx!==i) });

  // ===== UI =====
  return (
    <div className="min-h-screen bg-gray-50 p-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Header */}
      <div className="lg:col-span-2 flex flex-wrap items-center gap-3 mb-[-8px]">
        <label className="text-sm text-gray-600">Data:</label>
        <input type="date" value={dataCurenta} onChange={(e)=>setDataCurenta(e.target.value)} className="border p-2 rounded" />
        <button onClick={()=>setModalRaport(true)} className="ml-auto px-4 py-2 bg-purple-600 text-white rounded">📊 Raport</button>
      </div>

      {/* Angajați */}
      <div className="bg-white rounded-2xl shadow-xl p-5">
        <h2 className="text-xl font-bold mb-4">📋 Pontaj Angajați</h2>
        <div className="flex gap-2 mb-3">
          <input className="border rounded p-2 w-full" placeholder="Nume" value={numeNou} onChange={(e)=>setNumeNou(e.target.value)} />
          <input className="border rounded p-2 w-28" placeholder="Matricol" value={matricolNou} onChange={(e)=>setMatricolNou(e.target.value)} />
          <button onClick={adaugaAngajat} className="px-4 py-2 bg-green-600 text-white rounded">➕</button>
        </div>
        <div className="flex flex-wrap gap-2 mb-3">
          <button onClick={selecteazaToti} className="px-3 py-1 bg-blue-600 text-white rounded">Selectează toți</button>
          <button onClick={deselecteazaToti} className="px-3 py-1 bg-gray-600 text-white rounded">Deselectează</button>
        </div>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <input type="time" className="border rounded p-2" value={oraStartSelectati} onChange={(e)=>setOraStartSelectati(e.target.value)} />
          <button onClick={seteazaStartSelectati} className="px-3 py-1 bg-green-600 text-white rounded">Setează start</button>
        </div>
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <input type="time" className="border rounded p-2" value={oraFinalSelectati} onChange={(e)=>setOraFinalSelectati(e.target.value)} />
          <button onClick={seteazaFinalSelectati} className="px-3 py-1 bg-blue-600 text-white rounded">Setează final</button>
        </div>

        <div className="space-y-2">
          {zi.angajati.map(a=>(
            <div key={a.id} className="border rounded p-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={a.selectat} onChange={()=>toggleSelect(a.id)} />
                <div>
                  <div className="font-semibold">{a.nume}</div>
                  <div className="text-sm text-gray-600">Matricol: {a.matricol}</div>
                  <div className="text-xs text-gray-500">Start: {a.start||"-"} | Final: {a.final||"-"} | Ore: {oreLucrate(a)||"-"}</div>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={()=>setOra(a.id,"start")} className="px-2 py-1 bg-green-600 text-white rounded">Start</button>
                <button onClick={()=>setOra(a.id,"final")} className="px-2 py-1 bg-blue-600 text-white rounded">Final</button>
                <button onClick={()=>stergeAngajat(a.id)} className="px-2 py-1 bg-red-600 text-white rounded">🗑️</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lăzi */}
      <div className="bg-white rounded-2xl shadow-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">🧺 Gestionare Lăzi</h2>
          <button onClick={()=>setModalFormate(true)} className="px-4 py-2 bg-indigo-600 text-white rounded">📦 Formate</button>
        </div>
        <div className="flex flex-wrap gap-2 mb-4">
          {zi.angajati.map(a=>(
            <button key={a.id} onClick={()=>deschideModalLazi(a.id)} className="px-3 py-2 bg-orange-600 text-white rounded">
              {a.matricol}
            </button>
          ))}
        </div>
        <div className="p-4 bg-gray-100 rounded">
          <h3 className="font-semibold mb-2">📊 Raport General</h3>
          {Object.keys(laziTotal()).length===0 && <div className="text-gray-500">Nicio ladă înregistrată.</div>}
          {Object.entries(laziTotal()).map(([tip,nr])=>(
            <div key={tip} className="flex justify-between text-sm">
              <span>{tip}</span>
              <span>{nr} lăzi ({(nr*formatToKg(tip)).toFixed(2)} kg)</span>
            </div>
          ))}
          <div className="font-bold mt-2">Total: {totalLaziGeneral()} lăzi | {totalKgGeneral().toFixed(2)} kg</div>
        </div>
      </div>

      {/* Modal Lăzi */}
      {modalLazi && angajatSelectat!==null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-5">
            {(() => {
              const a = zi.angajati.find(x=>x.id===angajatSelectat);
              return (
                <>
                  <h3 className="text-lg font-bold mb-2">Nr. Matricol: {a?.matricol}</h3>
                  <div className="text-sm mb-3">
                    <div>Start: {a?.start || "-"}</div>
                    <div>Final: {a?.final || "-"}</div>
                    <div className="font-semibold">Ore lucrate: {a ? oreLucrate(a) || "-" : "-"}</div>
                  </div>
                </>
              );
            })()}
            <div className="mb-3 text-sm">
              <div className="font-semibold mb-1">Total lăzi curente:</div>
              {Object.entries(laziPerAngajat(angajatSelectat)).map(([fmt,nr])=>(
                <div key={fmt} className="flex items-center justify-between py-1">
                  <span>{fmt}: {nr} lăzi ({(nr*formatToKg(fmt)).toFixed(2)} kg)</span>
                  <div className="flex gap-2">
                    <button onClick={()=>modificaCantitate(angajatSelectat, fmt, -1)} className="px-2 py-1 bg-red-500 text-white rounded">➖</button>
                    <button onClick={()=>modificaCantitate(angajatSelectat, fmt, +1)} className="px-2 py-1 bg-green-600 text-white rounded">➕</button>
                  </div>
                </div>
              ))}
              <div className="font-bold mt-2">
                {(() => {
                  const map = laziPerAngajat(angajatSelectat);
                  const totalL = Object.values(map).reduce((a,b)=>a+b,0);
                  const totalKg = Object.entries(map).reduce((acc,[fmt,nr])=>acc+nr*formatToKg(fmt),0);
                  return <>Total: {totalL} lăzi | {totalKg.toFixed(2)} kg</>;
                })()}
              </div>
            </div>
            <div className="mb-3">
              <label className="block text-sm mb-1">Format</label>
              <select value={formatSelectat} onChange={(e)=>setFormatSelectat(e.target.value)} className="border rounded p-2 w-full">
                <option value="">Selectează format</option>
                {zi.formate.map((f,i)=>(<option key={i} value={f}>{f}</option>))}
              </select>
            </div>
            <div className="mb-4">
              <label className="block text-sm mb-1">Cantitate (poți pune și negativ):</label>
              <input type="number" value={cantitate} onChange={(e)=>setCantitate(Number(e.target.value))} className="border rounded p-2 w-full" />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={confirmaLazi} className="px-4 py-2 bg-green-600 text-white rounded">Confirmă</button>
              <button onClick={()=>setModalLazi(false)} className="px-4 py-2 bg-gray-600 text-white rounded">Închide</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Formate */}
      {modalFormate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-5">
            <h3 className="text-lg font-bold mb-3">📦 Administrare Formate</h3>
            <div className="space-y-2 mb-4">
              {zi.formate.map((f,i)=>(
                <div key={i} className="flex items-center gap-2">
                  {editIndex===i ? (
                    <>
                      <input className="border rounded p-2 flex-1" value={editValue} onChange={(e)=>setEditValue(e.target.value)} />
                      <button onClick={salveazaFormat} className="px-3 py-1 bg-green-600 text-white rounded">Salvează</button>
                      <button onClick={()=>{setEditIndex(null); setEditValue("");}} className="px-3 py-1 bg-gray-600 text-white rounded">Anulează</button>
                    </>
                  ) : (
                    <>
                      <div className="flex-1">{f}</div>
                      <button onClick={()=>incepeEditFormat(i)} className="px-3 py-1 bg-blue-600 text-white rounded">Editează</button>
                      <button onClick={()=>stergeFormat(i)} className="px-3 py-1 bg-red-600 text-white rounded">Șterge</button>
                    </>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input className="border rounded p-2 flex-1" placeholder="ex: 750g" value={formatNou} onChange={(e)=>setFormatNou(e.target.value)} />
              <button onClick={adaugaFormat} className="px-3 py-2 bg-indigo-600 text-white rounded">Adaugă</button>
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={()=>setModalFormate(false)} className="px-4 py-2 bg-gray-600 text-white rounded">Închide</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Raport */}
      {modalRaport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 overflow-auto">
          <div className="bg-white rounded-xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-xl font-bold">📊 Raport Zilnic</h2>
              <input type="date" value={dataCurenta} onChange={(e)=>setDataCurenta(e.target.value)} className="ml-auto border p-2 rounded" />
            </div>
            {zi.angajati.length===0 && <div className="text-gray-500">Nu există angajați în această zi.</div>}
            {zi.angajati.map(a=>(
              <div key={a.id} className="border rounded p-3 mb-3">
                <div className="font-semibold">{a.nume} (Matricol: {a.matricol})</div>
                <div className="text-sm mb-1">Start: {a.start||"-"} | Final: {a.final||"-"} | Ore: {oreLucrate(a)||"-"}</div>
                {Object.entries(laziPerAngajat(a.id)).map(([fmt,nr])=>(
                  <div key={fmt} className="text-sm">{fmt}: {nr} lăzi ({(nr*formatToKg(fmt)).toFixed(2)} kg)</div>
                ))}
                <div className="font-semibold mt-1">
                  {(() => {
                    const map=laziPerAngajat(a.id);
                    const tL=Object.values(map).reduce((x,y)=>x+y,0);
                    const tKg=Object.entries(map).reduce((acc,[f,n])=>acc+n*formatToKg(f),0);
                    return <>Total: {tL} lăzi | {tKg.toFixed(2)} kg</>;
                  })()}
                </div>
              </div>
            ))}
            <div className="p-3 bg-gray-100 rounded">
              <div className="font-bold">Total General</div>
              <div>{totalLaziGeneral()} lăzi | {totalKgGeneral().toFixed(2)} kg</div>
            </div>
            <div className="flex justify-end mt-4">
              <button onClick={()=>setModalRaport(false)} className="px-4 py-2 bg-gray-600 text-white rounded">Închide</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
