"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clientApi } from "../clientApi";

export default function ClientBillingPage() {
  const [me, setMe] = useState(null);
  const [guildId, setGuildId] = useState("");
  const [plan, setPlan] = useState("premium");
  const [message, setMessage] = useState("");

  async function load() {
    const data = await clientApi("/me").catch(() => null);
    if (data?.ok) setMe(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function markPaid() {
    setMessage("");

    const data = await clientApi("/mark-paid", {
      method: "POST",
      body: JSON.stringify({ guildId, plan })
    });

    if (!data.ok) setMessage(data.error || "Erreur activation.");
    else {
      setMessage("Licence activee. Cle: " + data.license.key);
      load();
    }
  }

  return (
    <main className="min-h-screen bg-black text-white p-8">
      <div className="max-w-5xl mx-auto">
        <Link href="/client" className="text-zinc-400">Retour</Link>
        <h1 className="text-5xl font-black mt-4">Billing Client</h1>
        <p className="text-zinc-400 mt-2">Paiement PayPal + activation licence.</p>

        <div className="grid grid-cols-3 gap-5 mt-8">
          <Plan title="Premium" price="4.99 EUR" />
          <Plan title="Premium Pro" price="9.99 EUR" />
          <Plan title="Total Access" price="19.99 EUR" />
        </div>

        <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
          <h2 className="text-3xl font-black">Activation licence</h2>
          <p className="text-zinc-400 mt-2">
            Le client paye via PayPal, puis active sa licence. Pour validation manuelle, tu peux verifier le paiement.
          </p>

          <a href={me?.paypal || "https://www.paypal.com/paypalme/StShop461"} target="_blank" className="block text-center mt-6 bg-yellow-500 text-black p-4 rounded-xl font-black">
            Payer avec PayPal
          </a>

          <div className="grid grid-cols-2 gap-4 mt-5">
            <input value={guildId} onChange={(e) => setGuildId(e.target.value)} placeholder="ID serveur Discord" className="bg-black border border-zinc-800 p-4 rounded-xl" />
            <select value={plan} onChange={(e) => setPlan(e.target.value)} className="bg-black border border-zinc-800 p-4 rounded-xl">
              <option value="premium">Premium</option>
              <option value="pro">Premium Pro</option>
              <option value="total">Total Access</option>
            </select>
          </div>

          <button onClick={markPaid} className="mt-5 w-full bg-indigo-600 p-4 rounded-xl font-black">
            J ai paye - Activer ma licence
          </button>

          {message && <div className="mt-4 bg-black border border-zinc-800 p-4 rounded-xl">{message}</div>}
        </div>
      </div>
    </main>
  );
}

function Plan({ title, price }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
      <h2 className="text-2xl font-black">{title}</h2>
      <p className="text-yellow-400 text-4xl font-black mt-3">{price}</p>
    </div>
  );
}

