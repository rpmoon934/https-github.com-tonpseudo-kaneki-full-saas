"use client";

import { useEffect, useState } from "react";
import Shell from "../components/Shell";
import { useServer } from "../components/ServerContext";

export default function PremiumPage() {
  const server = useServer();
  const guildId = server?.selectedGuildId || "";

  const [user, setUser] = useState(null);
  const [overview, setOverview] = useState(null);
  const [targetUserId, setTargetUserId] = useState("");
  const [targetGuildId, setTargetGuildId] = useState("");
  const [plan, setPlan] = useState("premium");
  const [message, setMessage] = useState("");

  async function load(userId) {
    const query = new URLSearchParams({
      userId: userId || "",
      guildId: guildId || ""
    });

    const data = await fetch("http://localhost:3001/api/premium/overview?" + query.toString(), {
      credentials: "include"
    }).then((res) => res.json()).catch(() => null);

    setOverview(data);
  }

  useEffect(() => {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then(async (me) => {
        if (me?.id) {
          setUser(me);
          setTargetUserId(me.id);
          setTargetGuildId(guildId);
          await load(me.id);
        } else {
          await load("");
        }
      })
      .catch(() => load(""));
  }, [guildId]);

  async function createLicense(source = "license") {
    setMessage("");

    const endpoint = source === "paypal"
      ? "http://localhost:3001/api/premium/paypal/manual-paid"
      : "http://localhost:3001/api/premium/license/create";

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        requesterId: user?.id,
        userId: targetUserId,
        guildId: targetGuildId,
        plan
      })
    });

    const data = await res.json();

    if (!data.ok) {
      setMessage("Erreur: " + (data.error || JSON.stringify(data)));
    } else {
      setMessage(data.message || "Licence creee.");
      await load(user?.id);
    }
  }

  async function revokeLicense(licenseId) {
    setMessage("");

    const res = await fetch("http://localhost:3001/api/premium/license/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        requesterId: user?.id,
        licenseId
      })
    });

    const data = await res.json();

    if (!data.ok) {
      setMessage("Erreur: " + (data.error || JSON.stringify(data)));
    } else {
      setMessage("Licence retiree.");
      await load(user?.id);
    }
  }

  return (
    <Shell user={user}>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-5xl font-black">Premium PRO System</h1>
          <p className="text-zinc-400 mt-2">
            Gestion des abonnements, licences, serveurs premium et PayPal.
          </p>
        </div>

        <div className={`rounded-3xl px-6 py-4 border ${overview?.isTotalAccess ? "bg-yellow-500 text-black border-yellow-400" : overview?.isPremiumUser ? "bg-indigo-600 border-indigo-500" : "bg-zinc-900 border-zinc-800"}`}>
          <p className="text-sm opacity-80">Ton statut</p>
          <p className="text-2xl font-black">
            {overview?.isTotalAccess ? "TOTAL ACCESS" : overview?.isPremiumUser ? "PREMIUM" : "FREE"}
          </p>
        </div>
      </div>

      {!user && (
        <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
          <h2 className="text-2xl font-black">Connexion requise</h2>
          <p className="text-zinc-400 mt-2">Connecte-toi avec Discord pour gerer le premium.</p>
          <a href="http://localhost:3001/auth/discord/start" className="inline-block mt-4 bg-indigo-600 px-5 py-3 rounded-xl font-bold">
            Login Discord
          </a>
        </div>
      )}

      <div className="grid grid-cols-4 gap-5 mt-10">
        <Card title="Utilisateurs premium" value={overview?.counts?.premiumUsers ?? 0} />
        <Card title="Serveurs premium" value={overview?.counts?.premiumGuilds ?? 0} />
        <Card title="Licences actives" value={overview?.counts?.activeLicenses ?? 0} />
        <Card title="PayPal" value={overview?.paypal?.username || "kanekisk"} />
      </div>

      <div className="grid grid-cols-3 gap-6 mt-8">
        {(overview?.plans || []).map((p) => (
          <div key={p.id} className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
            <h2 className="text-3xl font-black">{p.name}</h2>
            <p className="text-yellow-400 text-4xl font-black mt-4">{p.price}â‚¬</p>
            <p className="text-zinc-400 mt-2">
              {p.durationDays === 0 ? "A vie / createur" : `${p.durationDays} jours`}
            </p>
            <div className="mt-5 space-y-2">
              <div className="bg-black border border-zinc-800 p-3 rounded-xl">Max serveurs: {p.maxGuilds}</div>
              <div className="bg-black border border-zinc-800 p-3 rounded-xl">Tickets PRO inclus</div>
              <div className="bg-black border border-zinc-800 p-3 rounded-xl">Dashboard premium</div>
            </div>
            <a href={overview?.paypal?.link || "https://www.paypal.com/paypalme/StShop461"} target="_blank" className="block text-center mt-5 bg-yellow-500 text-black rounded-xl py-3 font-black">
              Acheter PayPal
            </a>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
        <h2 className="text-3xl font-black">Admin Premium</h2>
        <p className="text-zinc-400 mt-2">
          Acces admin requis. Mets ton ID dans <b>bot/premium-users.json</b> dans <b>ownerIds</b> ou <b>totalAccessUsers</b>.
        </p>

        <div className="grid grid-cols-4 gap-4 mt-6">
          <div>
            <label className="text-sm text-zinc-400">ID utilisateur</label>
            <input value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)} className="mt-2 bg-black border border-zinc-800 p-4 rounded-xl w-full" />
          </div>

          <div>
            <label className="text-sm text-zinc-400">ID serveur</label>
            <input value={targetGuildId} onChange={(e) => setTargetGuildId(e.target.value)} className="mt-2 bg-black border border-zinc-800 p-4 rounded-xl w-full" />
          </div>

          <div>
            <label className="text-sm text-zinc-400">Plan</label>
            <select value={plan} onChange={(e) => setPlan(e.target.value)} className="mt-2 bg-black border border-zinc-800 p-4 rounded-xl w-full">
              {(overview?.plans || []).map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button onClick={() => createLicense("license")} className="w-full bg-indigo-600 hover:bg-indigo-500 p-4 rounded-xl font-black">
              Creer licence
            </button>
          </div>
        </div>

        <button
  type="button"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    createLicense("paypal");
  }}
  className="mt-4 bg-yellow-500 hover:bg-yellow-400 text-black p-4 rounded-xl font-black cursor-pointer z-50 relative w-full"
>
  Marquer PayPal comme paye + activer
</button>

        {message && <div className="mt-5 bg-black border border-zinc-800 rounded-xl p-4">{message}</div>}
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
        <h2 className="text-3xl font-black">Licences</h2>

        <div className="space-y-3 mt-6">
          {(overview?.allLicenses || overview?.userLicenses || []).map((license) => (
            <div key={license.id} className="grid grid-cols-6 gap-3 bg-black border border-zinc-800 rounded-2xl p-4 items-center">
              <div>
                <p className="text-zinc-500 text-xs">Plan</p>
                <p className="font-black">{license.plan}</p>
              </div>
              <div>
                <p className="text-zinc-500 text-xs">User</p>
                <p className="break-all">{license.userId || "-"}</p>
              </div>
              <div>
                <p className="text-zinc-500 text-xs">Serveur</p>
                <p className="break-all">{license.guildId || "-"}</p>
              </div>
              <div>
                <p className="text-zinc-500 text-xs">Source</p>
                <p>{license.source}</p>
              </div>
              <div>
                <p className="text-zinc-500 text-xs">Statut</p>
                <p className={license.active ? "text-green-400 font-black" : "text-red-400 font-black"}>{license.active ? "ACTIVE" : "OFF"}</p>
              </div>
              <button onClick={() => revokeLicense(license.id)} className="bg-red-600 p-3 rounded-xl font-black">
                Retirer
              </button>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}

function Card({ title, value }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
      <p className="text-zinc-400">{title}</p>
      <p className="text-4xl font-black mt-2 break-all">{value}</p>
    </div>
  );
}
