"use client";

import { useEffect, useState } from "react";
import Shell from "../components/Shell";
import { useServer } from "../components/ServerContext";

export default function GiveawaysPage() {
  const server = useServer();
  const guildId = server?.selectedGuildId || "default";

  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [giveaways, setGiveaways] = useState([]);
  const [message, setMessage] = useState("");

  const [config, setConfig] = useState({
    enabled: true,
    logsChannelId: "",
    managerRoleId: "",
    requiredRoleId: "",
    blacklistRoleId: "",
    minAccountDays: 0,
    embedColor: 5793266,
    autoDmWinner: true,
    premiumOnly: false,
    footer: "Kaneki Giveaway System",
    joinMessage: "Participation validee.",
    alreadyJoinedMessage: "Tu participes deja a ce giveaway.",
    endedMessage: "Ce giveaway est termine.",
    noWinnerMessage: "Aucun participant valide."
  });

  async function load() {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => { if (data) setUser(data); })
      .catch(() => {});

    const cfg = await fetch(`http://localhost:3001/api/giveaways/config?guildId=${guildId}`)
      .then((res) => res.json())
      .catch(() => null);

    if (cfg) setConfig((old) => ({ ...old, ...cfg }));

    const list = await fetch(`http://localhost:3001/api/giveaways/list?guildId=${guildId}`)
      .then((res) => res.json())
      .catch(() => null);

    setGiveaways(list?.giveaways || []);

    const st = await fetch(`http://localhost:3001/api/giveaways/stats?guildId=${guildId}`)
      .then((res) => res.json())
      .catch(() => null);

    setStats(st);
  }

  useEffect(() => {
    load();
  }, [guildId]);

  function update(key, value) {
    setConfig((old) => ({ ...old, [key]: value }));
  }

  async function save() {
    setMessage("");

    const res = await fetch("http://localhost:3001/api/giveaways/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guildId, ...config })
    });

    const data = await res.json();

    if (!data.ok) setMessage("Erreur sauvegarde.");
    else setMessage("Configuration giveaways sauvegardee.");
  }

  return (
    <Shell user={user}>
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-5xl font-black">Giveaways PRO</h1>
          <p className="text-zinc-400 mt-2">
            Configuration complete des giveaways Kaneki par serveur.
          </p>
          <p className="text-indigo-400 mt-2 font-bold">
            Serveur actif: {server?.selectedGuild?.name || guildId}
          </p>
        </div>

        <button onClick={load} className="bg-zinc-800 hover:bg-zinc-700 px-5 py-3 rounded-xl font-black">
          Actualiser
        </button>
      </div>

      <div className="grid grid-cols-4 gap-5 mt-10">
        <Card title="Total" value={stats?.total ?? 0} />
        <Card title="Actifs" value={stats?.active ?? 0} />
        <Card title="Participants" value={stats?.participants ?? 0} />
        <Card title="Gagnants" value={stats?.winners ?? 0} />
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
        <h2 className="text-3xl font-black">Configuration principale</h2>

        <div className="grid grid-cols-2 gap-4 mt-6">
          <Check label="Activer les giveaways" value={config.enabled} setValue={(v) => update("enabled", v)} />
          <Check label="DM automatiquement les gagnants" value={config.autoDmWinner} setValue={(v) => update("autoDmWinner", v)} />
          <Check label="Giveaways premium only" value={config.premiumOnly} setValue={(v) => update("premiumOnly", v)} />
          <Field label="Couleur embed" value={config.embedColor} setValue={(v) => update("embedColor", Number(v))} type="number" />
          <Field label="ID salon logs" value={config.logsChannelId} setValue={(v) => update("logsChannelId", v)} />
          <Field label="ID role manager" value={config.managerRoleId} setValue={(v) => update("managerRoleId", v)} />
          <Field label="ID role requis pour participer" value={config.requiredRoleId} setValue={(v) => update("requiredRoleId", v)} />
          <Field label="ID role blacklist" value={config.blacklistRoleId} setValue={(v) => update("blacklistRoleId", v)} />
          <Field label="Age minimum du compte en jours" value={config.minAccountDays} setValue={(v) => update("minAccountDays", Number(v))} type="number" />
          <Field label="Footer embed" value={config.footer} setValue={(v) => update("footer", v)} />
        </div>
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
        <h2 className="text-3xl font-black">Messages custom</h2>

        <div className="grid grid-cols-2 gap-4 mt-6">
          <Field label="Message participation" value={config.joinMessage} setValue={(v) => update("joinMessage", v)} />
          <Field label="Deja inscrit" value={config.alreadyJoinedMessage} setValue={(v) => update("alreadyJoinedMessage", v)} />
          <Field label="Giveaway termine" value={config.endedMessage} setValue={(v) => update("endedMessage", v)} />
          <Field label="Aucun gagnant" value={config.noWinnerMessage} setValue={(v) => update("noWinnerMessage", v)} />
        </div>

        <button onClick={save} className="mt-6 bg-indigo-600 hover:bg-indigo-500 px-6 py-4 rounded-xl font-black">
          Sauvegarder configuration giveaways
        </button>

        {message && <div className="mt-5 bg-black border border-zinc-800 p-4 rounded-xl">{message}</div>}
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
        <h2 className="text-3xl font-black">Giveaways du serveur</h2>

        <div className="space-y-3 mt-6">
          {giveaways.map((g) => (
            <div key={g.id} className="grid grid-cols-6 gap-3 bg-black border border-zinc-800 rounded-2xl p-4 items-center">
              <div>
                <p className="text-xs text-zinc-500">Prix</p>
                <p className="font-black">{g.prize}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Gagnants</p>
                <p>{g.winnerCount}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Participants</p>
                <p>{g.participants?.length || 0}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Statut</p>
                <p className={g.active ? "text-green-400 font-black" : "text-red-400 font-black"}>{g.active ? "ACTIF" : "TERMINE"}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Fin</p>
                <p>{g.endAt ? new Date(g.endAt).toLocaleString() : "-"}</p>
              </div>
              <div className="text-zinc-400 text-sm break-all">{g.id}</div>
            </div>
          ))}

          {!giveaways.length && (
            <div className="bg-black border border-zinc-800 rounded-2xl p-5 text-zinc-400">
              Aucun giveaway sauvegarde pour ce serveur.
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}

function Card({ title, value }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
      <p className="text-zinc-400">{title}</p>
      <p className="text-4xl font-black mt-2">{value}</p>
    </div>
  );
}

function Field({ label, value, setValue, type = "text" }) {
  return (
    <div>
      <label className="text-sm text-zinc-400">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="mt-2 w-full bg-black border border-zinc-800 p-4 rounded-xl outline-none focus:border-indigo-500"
      />
    </div>
  );
}

function Check({ label, value, setValue }) {
  return (
    <label className="bg-black border border-zinc-800 p-4 rounded-xl flex items-center gap-3 cursor-pointer">
      <input type="checkbox" checked={!!value} onChange={(e) => setValue(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
