"use client";

import { useEffect, useMemo, useState } from "react";
import Shell from "../components/Shell";

export default function AdminClientsPage() {
  const [user, setUser] = useState(null);
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  async function load(currentUser = user) {
    setMessage("");

    const me = currentUser || await fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .catch(() => null);

    if (me?.id) setUser(me);

    const requesterId = me?.id || "";
    const overview = await fetch(`http://localhost:3001/api/admin-clients/overview?requesterId=${requesterId}`, {
      credentials: "include"
    })
      .then((res) => res.json())
      .catch(() => null);

    setData(overview);
    if (!overview?.ok) setMessage(overview?.error || "Acces refuse.");
  }

  useEffect(() => {
    load();
  }, []);

  const clients = useMemo(() => {
    const list = data?.clients || [];
    if (!search.trim()) return list;

    const q = search.toLowerCase();
    return list.filter((c) =>
      c.username?.toLowerCase().includes(q) ||
      c.discordId?.includes(q) ||
      c.discordTag?.toLowerCase().includes(q) ||
      c.guilds?.join(" ").includes(q)
    );
  }, [data, search]);

  async function saveClient() {
    if (!selected) return;

    const res = await fetch("http://localhost:3001/api/admin-clients/client/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        requesterId: user?.id,
        clientId: selected.id,
        plan: selected.plan,
        paid: selected.paid,
        discordId: selected.discordId,
        discordTag: selected.discordTag,
        guilds: String(selected.guildsText || selected.guilds?.join(",") || "")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean)
      })
    });

    const result = await res.json();

    if (!result.ok) setMessage(result.error || "Erreur sauvegarde.");
    else {
      setMessage("Client sauvegarde.");
      await load();
    }
  }

  async function deleteClient(clientId) {
    if (!confirm("Supprimer ce client ?")) return;

    const res = await fetch("http://localhost:3001/api/admin-clients/client/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        requesterId: user?.id,
        clientId
      })
    });

    const result = await res.json();

    if (!result.ok) setMessage(result.error || "Erreur suppression.");
    else {
      setSelected(null);
      setMessage("Client supprime.");
      await load();
    }
  }

  async function toggleLicense(licenseId) {
    const res = await fetch("http://localhost:3001/api/admin-clients/license/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        requesterId: user?.id,
        licenseId
      })
    });

    const result = await res.json();

    if (!result.ok) setMessage(result.error || "Erreur licence.");
    else {
      setMessage("Licence modifiee.");
      await load();
    }
  }

  return (
    <Shell user={user}>
      <div className="flex items-start justify-between gap-5">
        <div>
          <h1 className="text-5xl font-black">Clients Admin</h1>
          <p className="text-zinc-400 mt-2">
            Gestion des clients, abonnements, licences et serveurs.
          </p>
        </div>

        <button onClick={() => load()} className="bg-zinc-800 hover:bg-zinc-700 px-5 py-3 rounded-xl font-black">
          Actualiser
        </button>
      </div>

      {message && (
        <div className="mt-6 bg-black border border-zinc-800 rounded-xl p-4">
          {message}
        </div>
      )}

      <div className="grid grid-cols-5 gap-5 mt-8">
        <Stat title="Clients" value={data?.stats?.clients || 0} />
        <Stat title="Payants" value={data?.stats?.paidClients || 0} />
        <Stat title="Premium" value={data?.stats?.premiumClients || 0} />
        <Stat title="Licences actives" value={data?.stats?.activeLicenses || 0} />
        <Stat title="Serveurs" value={data?.stats?.guilds || 0} />
      </div>

      <div className="grid grid-cols-[1.2fr_1fr] gap-6 mt-8">
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
          <div className="flex justify-between items-center gap-4">
            <h2 className="text-3xl font-black">Liste clients</h2>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher client, Discord, serveur..."
              className="bg-black border border-zinc-800 px-4 py-3 rounded-xl w-80 outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-3 mt-6 max-h-[650px] overflow-auto pr-2">
            {clients.map((client) => (
              <button
                key={client.id}
                onClick={() => setSelected({ ...client, guildsText: client.guilds?.join(", ") || "" })}
                className={`w-full text-left border rounded-2xl p-4 transition ${
                  selected?.id === client.id
                    ? "bg-indigo-600/20 border-indigo-500"
                    : "bg-black border-zinc-800 hover:border-zinc-600"
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xl font-black">{client.username}</p>
                    <p className="text-zinc-400 text-sm mt-1">
                      Discord: {client.discordTag || client.discordId || "Non lie"}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className={client.premiumActive ? "text-green-400 font-black" : "text-zinc-500 font-black"}>
                      {client.premiumActive ? "PREMIUM" : "FREE"}
                    </p>
                    <p className="text-yellow-400 text-sm">{client.plan}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 mt-4 text-sm">
                  <Mini label="Licences" value={client.licenses?.length || 0} />
                  <Mini label="Serveurs" value={client.guilds?.length || 0} />
                  <Mini label="PayÃ©" value={client.paid ? "Oui" : "Non"} />
                </div>
              </button>
            ))}

            {!clients.length && (
              <div className="bg-black border border-zinc-800 rounded-2xl p-5 text-zinc-400">
                Aucun client trouve.
              </div>
            )}
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
          {!selected ? (
            <div>
              <h2 className="text-3xl font-black">Details client</h2>
              <p className="text-zinc-400 mt-2">Selectionne un client pour voir ses infos.</p>
            </div>
          ) : (
            <div>
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h2 className="text-3xl font-black">{selected.username}</h2>
                  <p className="text-zinc-400 mt-1">ID client: {selected.id}</p>
                </div>

                <button onClick={() => deleteClient(selected.id)} className="bg-red-600 hover:bg-red-500 px-4 py-3 rounded-xl font-black">
                  Supprimer
                </button>
              </div>

              <div className="space-y-4 mt-6">
                <Field label="Discord ID" value={selected.discordId || ""} onChange={(v) => setSelected({ ...selected, discordId: v })} />
                <Field label="Discord Tag" value={selected.discordTag || ""} onChange={(v) => setSelected({ ...selected, discordTag: v })} />

                <div>
                  <label className="text-sm text-zinc-400">Plan</label>
                  <select
                    value={selected.plan || "free"}
                    onChange={(e) => setSelected({ ...selected, plan: e.target.value })}
                    className="mt-2 w-full bg-black border border-zinc-800 p-4 rounded-xl outline-none"
                  >
                    <option value="free">Free</option>
                    <option value="premium">Premium</option>
                    <option value="pro">Premium Pro</option>
                    <option value="total">Total Access</option>
                  </select>
                </div>

                <label className="bg-black border border-zinc-800 p-4 rounded-xl flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!selected.paid}
                    onChange={(e) => setSelected({ ...selected, paid: e.target.checked })}
                  />
                  <span>Client payÃ©</span>
                </label>

                <div>
                  <label className="text-sm text-zinc-400">Serveurs liÃ©s, sÃ©parÃ©s par virgules</label>
                  <textarea
                    value={selected.guildsText || ""}
                    onChange={(e) => setSelected({ ...selected, guildsText: e.target.value })}
                    className="mt-2 w-full bg-black border border-zinc-800 p-4 rounded-xl outline-none min-h-24"
                  />
                </div>

                <button onClick={saveClient} className="w-full bg-indigo-600 hover:bg-indigo-500 p-4 rounded-xl font-black">
                  Sauvegarder client
                </button>
              </div>

              <div className="mt-8">
                <h3 className="text-2xl font-black">Licences</h3>

                <div className="space-y-3 mt-4">
                  {(selected.licenses || []).map((license) => (
                    <div key={license.id} className="bg-black border border-zinc-800 rounded-2xl p-4">
                      <div className="flex justify-between items-start gap-3">
                        <div>
                          <p className="font-black break-all">{license.key || license.id}</p>
                          <p className="text-zinc-400 text-sm mt-1">
                            Plan: {license.plan} | Serveur: {license.guildId || "-"}
                          </p>
                          <p className="text-zinc-500 text-sm">
                            Expire: {license.expiresAt ? new Date(license.expiresAt).toLocaleDateString() : "Jamais"}
                          </p>
                        </div>

                        <button
                          onClick={() => toggleLicense(license.id)}
                          className={license.active ? "bg-red-600 px-4 py-2 rounded-xl font-bold" : "bg-green-600 px-4 py-2 rounded-xl font-bold"}
                        >
                          {license.active ? "Desactiver" : "Activer"}
                        </button>
                      </div>
                    </div>
                  ))}

                  {!selected.licenses?.length && (
                    <div className="bg-black border border-zinc-800 rounded-2xl p-4 text-zinc-400">
                      Aucune licence pour ce client.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}

function Stat({ title, value }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
      <p className="text-zinc-400">{title}</p>
      <p className="text-4xl font-black mt-2">{value}</p>
    </div>
  );
}

function Mini({ label, value }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
      <p className="text-zinc-500 text-xs">{label}</p>
      <p className="font-black">{value}</p>
    </div>
  );
}

function Field({ label, value, onChange }) {
  return (
    <div>
      <label className="text-sm text-zinc-400">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full bg-black border border-zinc-800 p-4 rounded-xl outline-none focus:border-indigo-500"
      />
    </div>
  );
}
