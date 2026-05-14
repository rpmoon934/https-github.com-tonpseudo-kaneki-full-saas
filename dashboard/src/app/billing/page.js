"use client";

import { useEffect, useState } from "react";
import Shell from "../components/Shell";
import { useServer } from "../components/ServerContext";

export default function BillingPage() {
  const server = useServer();
  const guildId = server?.selectedGuildId || "default";

  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(null);
  const [plans, setPlans] = useState([]);
  const [message, setMessage] = useState("");
  const [targetId, setTargetId] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadStatus(userId) {
    const data = await fetch(`http://localhost:3001/api/billing/status?userId=${userId}`, {
      credentials: "include"
    }).then((res) => res.json()).catch(() => null);

    setStatus(data);
  }

  useEffect(() => {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then(async (me) => {
        if (me && me.id) {
          setUser(me);
          setTargetId(me.id);
          await loadStatus(me.id);
        }
      })
      .catch(() => {});

    fetch("http://localhost:3001/api/billing/plans")
      .then((res) => res.json())
      .then((data) => setPlans(data?.plans || []))
      .catch(() => {});
  }, []);

  async function manualActivate(plan) {
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("http://localhost:3001/api/billing/manual-activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          requesterId: user?.id,
          userId: targetId,
          plan,
          guildId
        })
      });

      const data = await res.json();

      if (!data.ok) {
        setMessage("Erreur activation: " + (data.error || JSON.stringify(data)));
      } else {
        setMessage("Premium active avec succes.");
        await loadStatus(targetId);
      }
    } catch (err) {
      setMessage("Erreur backend: " + err.message);
    }

    setLoading(false);
  }

  async function buyWithPayPalApi(plan) {
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("http://localhost:3001/api/billing/paypal/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ userId: user?.id, guildId, plan })
      });

      const data = await res.json();

      if (!data.ok) {
        setMessage("PayPal API: " + (data.error || JSON.stringify(data.details || data)));
      } else if (data.approvalUrl) {
        window.location.href = data.approvalUrl;
      } else {
        setMessage("PayPal order cree mais lien approval manquant.");
      }
    } catch (err) {
      setMessage("Erreur PayPal: " + err.message);
    }

    setLoading(false);
  }

  const premiumActive = status?.isPremium || status?.isTotalAccess;

  return (
    <Shell user={user}>
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-5xl font-black">Billing Premium</h1>
          <p className="text-zinc-400 mt-2">PayPal, abonnements, Total Access et licences serveur.</p>
        </div>

        <div className={`px-6 py-4 rounded-3xl border ${premiumActive ? "bg-yellow-500 text-black border-yellow-400" : "bg-zinc-900 border-zinc-800"}`}>
          <p className="text-sm opacity-80">Statut</p>
          <p className="text-2xl font-black">{status?.isTotalAccess ? "TOTAL ACCESS" : status?.isPremium ? "PREMIUM" : "NON ACTIF"}</p>
        </div>
      </div>

      {!user && (
        <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
          <h2 className="text-2xl font-black">Connexion requise</h2>
          <p className="text-zinc-400 mt-2">Connecte-toi avec Discord pour afficher ton statut premium.</p>
          <a href="http://localhost:3001/auth/discord/start" className="inline-block mt-5 bg-indigo-600 px-5 py-3 rounded-xl font-bold">Login Discord</a>
        </div>
      )}

      <div className="grid grid-cols-3 gap-5 mt-10">
        <InfoCard title="Ton Discord ID" value={user?.id || "Non connecte"} />
        <InfoCard title="Serveur actif" value={server?.selectedGuild?.name || guildId} />
        <InfoCard title="PayPal API" value={status?.paypal?.apiReady ? "READY" : "NON CONFIG"} />
      </div>

      <div className="grid grid-cols-2 gap-6 mt-8">
        {plans.map((plan) => (
          <div key={plan.id} className="bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-3xl font-black">{plan.name}</h2>
                <p className="text-zinc-400 mt-2">{plan.id === "total" ? "Acces complet createur." : "Licence premium serveur."}</p>
              </div>
              <div className="text-right">
                <p className="text-4xl font-black text-yellow-400">{plan.price}â‚¬</p>
                <p className="text-zinc-500">/ mois</p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {plan.features.map((feature) => (
                <div key={feature} className="bg-black border border-zinc-800 rounded-xl p-3">{feature}</div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 mt-6">
              <a href={status?.paypal?.link || "https://www.paypal.com/paypalme/StShop461"} target="_blank" className="text-center bg-yellow-500 hover:bg-yellow-400 text-black px-5 py-4 rounded-xl font-black">
                PayPal.me
              </a>

              <button onClick={() => buyWithPayPalApi(plan.id)} disabled={loading} className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-5 py-4 rounded-xl font-black">
                PayPal Auto
              </button>
            </div>

            {status?.isTotalAccess && (
              <button onClick={() => manualActivate(plan.id)} disabled={loading} className="mt-3 w-full bg-green-600 hover:bg-green-500 disabled:opacity-50 px-5 py-4 rounded-xl font-black">
                Activer ce plan pour l ID cible
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
        <h2 className="text-3xl font-black">Total Access Admin</h2>
        <p className="text-zinc-400 mt-2">
          Pour avoir acces ici, ton ID Discord doit etre dans <b>bot/premium-users.json</b> dans <b>totalAccessUsers</b>.
        </p>

        <div className="grid grid-cols-2 gap-4 mt-6">
          <div>
            <label className="text-sm text-zinc-400">ID Discord cible</label>
            <input value={targetId} onChange={(e) => setTargetId(e.target.value)} className="mt-2 w-full bg-black border border-zinc-800 p-4 rounded-xl" placeholder="ID Discord utilisateur" />
          </div>

          <div className="bg-black border border-zinc-800 rounded-xl p-4">
            <p className="text-sm text-zinc-400">Ton acces</p>
            <p className="text-2xl font-black mt-1">{status?.isTotalAccess ? "TOTAL ACCESS OK" : "PAS TOTAL ACCESS"}</p>
          </div>
        </div>

        <div className="mt-6 bg-black border border-zinc-800 rounded-2xl p-5">
          <h3 className="font-black text-xl">Pourquoi tu n avais pas acces ?</h3>
          <p className="text-zinc-400 mt-2">
            Il faut mettre ton ID Discord personnel, pas l ID du bot. Ton ID actuel affiche ici : <b>{user?.id || "connecte-toi"}</b>.
          </p>
        </div>

        {message && <div className="mt-5 bg-black border border-zinc-800 rounded-xl p-4">{message}</div>}
      </div>
    </Shell>
  );
}

function InfoCard({ title, value }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
      <p className="text-zinc-400">{title}</p>
      <p className="text-2xl font-black mt-2 break-all">{value}</p>
    </div>
  );
}
