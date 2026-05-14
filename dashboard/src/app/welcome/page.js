"use client";

import { useEffect, useState } from "react";
import Shell from "../components/Shell";
import { useServer } from "../components/ServerContext";

export default function WelcomePage() {
  const server = useServer();
  const guildId = server?.selectedGuildId || "default";

  const [user, setUser] = useState(null);
  const [message, setMessage] = useState("");

  const [config, setConfig] = useState({
    welcomeEnabled: true,
    goodbyeEnabled: true,
    welcomeChannelId: "",
    goodbyeChannelId: "",
    welcomeTitle: "Bienvenue sur le serveur",
    welcomeMessage: "Bienvenue {user} sur {server}. Nous sommes maintenant {count} membres.",
    goodbyeTitle: "Au revoir",
    goodbyeMessage: "{user} a quitte {server}. Nous sommes maintenant {count} membres.",
    welcomeColor: 5793266,
    goodbyeColor: 15158332,
    showAvatar: true,
    showImage: true,
    welcomeImageUrl: "",
    goodbyeImageUrl: ""
  });

  useEffect(() => {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => { if (data) setUser(data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`http://localhost:3001/api/welcome/config?guildId=${guildId}`)
      .then((res) => res.json())
      .then((data) => setConfig((old) => ({ ...old, ...data })))
      .catch(() => {});
  }, [guildId]);

  function update(key, value) {
    setConfig((old) => ({ ...old, [key]: value }));
  }

  async function save() {
    setMessage("");

    const res = await fetch("http://localhost:3001/api/welcome/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guildId, ...config })
    });

    const data = await res.json();
    setMessage(data.ok ? "Configuration sauvegardee pour ce serveur." : "Erreur sauvegarde.");
  }

  return (
    <Shell user={user}>
      <h1 className="text-5xl font-black">Bienvenue / Au revoir</h1>
      <p className="text-zinc-400 mt-2">Serveur actif: {server?.selectedGuild?.name || guildId}</p>

      <div className="grid grid-cols-2 gap-6 mt-10">
        <Panel title="Bienvenue">
          <Check label="Activer bienvenue" value={config.welcomeEnabled} setValue={(v) => update("welcomeEnabled", v)} />
          <Field label="ID salon bienvenue" value={config.welcomeChannelId} setValue={(v) => update("welcomeChannelId", v)} placeholder="Salon ou envoyer le message" />
          <Field label="Titre bienvenue" value={config.welcomeTitle} setValue={(v) => update("welcomeTitle", v)} />
          <Area label="Message bienvenue" value={config.welcomeMessage} setValue={(v) => update("welcomeMessage", v)} />
          <Field label="Image bienvenue URL" value={config.welcomeImageUrl} setValue={(v) => update("welcomeImageUrl", v)} placeholder="https://..." />
          <Field label="Couleur embed" value={config.welcomeColor} setValue={(v) => update("welcomeColor", Number(v))} type="number" />
        </Panel>

        <Panel title="Au revoir">
          <Check label="Activer au revoir" value={config.goodbyeEnabled} setValue={(v) => update("goodbyeEnabled", v)} />
          <Field label="ID salon au revoir" value={config.goodbyeChannelId} setValue={(v) => update("goodbyeChannelId", v)} placeholder="Salon ou envoyer le message" />
          <Field label="Titre au revoir" value={config.goodbyeTitle} setValue={(v) => update("goodbyeTitle", v)} />
          <Area label="Message au revoir" value={config.goodbyeMessage} setValue={(v) => update("goodbyeMessage", v)} />
          <Field label="Image au revoir URL" value={config.goodbyeImageUrl} setValue={(v) => update("goodbyeImageUrl", v)} placeholder="https://..." />
          <Field label="Couleur embed" value={config.goodbyeColor} setValue={(v) => update("goodbyeColor", Number(v))} type="number" />
        </Panel>
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
        <h2 className="text-2xl font-black">Options image</h2>

        <div className="grid grid-cols-2 gap-4 mt-5">
          <Check label="Afficher la photo/avatar de l arrivant" value={config.showAvatar} setValue={(v) => update("showAvatar", v)} />
          <Check label="Afficher l image personnalisee" value={config.showImage} setValue={(v) => update("showImage", v)} />
        </div>

        <div className="mt-6 bg-black border border-zinc-800 rounded-2xl p-5">
          <h3 className="font-black text-xl">Variables disponibles</h3>
          <p className="text-zinc-400 mt-2">Tu peux utiliser: {"{user}"}, {"{username}"}, {"{tag}"}, {"{server}"}, {"{count}"}</p>
        </div>

        <button onClick={save} className="mt-6 bg-indigo-600 hover:bg-indigo-500 px-6 py-4 rounded-xl font-black">
          Sauvegarder bienvenue / au revoir
        </button>

        {message && <div className="mt-4 bg-black border border-zinc-800 p-4 rounded-xl">{message}</div>}
      </div>
    </Shell>
  );
}

function Panel({ title, children }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
      <h2 className="text-3xl font-black">{title}</h2>
      <div className="space-y-4 mt-5">{children}</div>
    </div>
  );
}

function Field({ label, value, setValue, placeholder = "", type = "text" }) {
  return (
    <div>
      <label className="text-sm text-zinc-400">{label}</label>
      <input type={type} value={value} onChange={(e) => setValue(e.target.value)} className="mt-2 w-full bg-black border border-zinc-800 p-4 rounded-xl outline-none focus:border-indigo-500" placeholder={placeholder} />
    </div>
  );
}

function Area({ label, value, setValue }) {
  return (
    <div>
      <label className="text-sm text-zinc-400">{label}</label>
      <textarea value={value} onChange={(e) => setValue(e.target.value)} className="mt-2 w-full h-32 bg-black border border-zinc-800 p-4 rounded-xl outline-none focus:border-indigo-500" />
    </div>
  );
}

function Check({ label, value, setValue }) {
  return (
    <label className="flex items-center gap-3 bg-black border border-zinc-800 p-4 rounded-xl cursor-pointer">
      <input type="checkbox" checked={!!value} onChange={(e) => setValue(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
