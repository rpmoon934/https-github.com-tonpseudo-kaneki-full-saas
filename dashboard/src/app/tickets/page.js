"use client";

import { useEffect, useState } from "react";
import Shell from "../components/Shell";
import { useServer } from "../components/ServerContext";

const emptyReason = {
  id: "",
  label: "",
  description: "",
  emoji: "ðŸŽ«",
  categoryKey: "support"
};

export default function TicketsPage() {
  const server = useServer();
  const guildId = server?.selectedGuildId || "default";

  const [user, setUser] = useState(null);
  const [ticketCategoryId, setTicketCategoryId] = useState("");
  const [panelChannelId, setPanelChannelId] = useState("");
  const [logsChannelId, setLogsChannelId] = useState("");
  const [staffRoleId, setStaffRoleId] = useState("");
  const [panelTitle, setPanelTitle] = useState("Kaneki Bot - Panel Tickets");
  const [panelDescription, setPanelDescription] = useState("Selectionne une raison dans le menu ci-dessous pour ouvrir un ticket.");
  const [ticketReasons, setTicketReasons] = useState([]);
  const [ticketCategories, setTicketCategories] = useState([]);
  const [message, setMessage] = useState("");
  const [loadingSave, setLoadingSave] = useState(false);
  const [loadingPanel, setLoadingPanel] = useState(false);

  useEffect(() => {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => { if (data) setUser(data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`http://localhost:3001/api/tickets/config?guildId=${guildId}`)
      .then((res) => res.json())
      .then((data) => {
        setTicketCategoryId(data.ticketCategoryId || "");
        setPanelChannelId(data.panelChannelId || "");
        setLogsChannelId(data.logsChannelId || "");
        setStaffRoleId(data.staffRoleId || "");
        setPanelTitle(data.panelTitle || "Kaneki Bot - Panel Tickets");
        setPanelDescription(data.panelDescription || "Selectionne une raison dans le menu ci-dessous pour ouvrir un ticket.");
        setTicketReasons(data.ticketReasons || []);
        setTicketCategories(data.ticketCategories || [
          { key: "support", name: "Ticket Support", categoryId: "" },
          { key: "illegal", name: "Ticket Dossier Illegal", categoryId: "" },
          { key: "staff", name: "Ticket Plainte Staff / Joueurs", categoryId: "" },
          { key: "boutique", name: "Ticket Boutique", categoryId: "" }
        ]);
      })
      .catch(() => {});
  }, [guildId]);

  function updateReason(index, key, value) {
    setTicketReasons((old) => {
      const copy = [...old];
      copy[index] = { ...copy[index], [key]: value };
      return copy;
    });
  }

  function addReason() {
    setTicketReasons((old) => [
      ...old,
      {
        ...emptyReason,
        id: `reason_${old.length + 1}`,
        label: `Nouvelle raison ${old.length + 1}`,
        description: "Explique ton besoin au staff"
      }
    ]);
  }

  function removeReason(index) {
    setTicketReasons((old) => old.filter((_, i) => i !== index));
  }

  function updateCategory(index, key, value) {
    setTicketCategories((old) => {
      const copy = [...old];
      copy[index] = { ...copy[index], [key]: value };
      return copy;
    });
  }

  function addCategory() {
    setTicketCategories((old) => [
      ...old,
      {
        key: `category_${old.length + 1}`,
        name: `Nouvelle rubrique ${old.length + 1}`,
        categoryId: ""
      }
    ]);
  }

  function removeCategory(index) {
    setTicketCategories((old) => old.filter((_, i) => i !== index));
  }

  async function saveConfig() {
    setLoadingSave(true);
    setMessage("");

    try {
      const res = await fetch("http://localhost:3001/api/tickets/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId,
          ticketCategoryId,
          panelChannelId,
          logsChannelId,
          staffRoleId,
          panelTitle,
          panelDescription,
          ticketReasons,
          ticketCategories
        })
      });

      const data = await res.json();

      if (!data.ok) setMessage("Erreur: " + (data.error || "impossible de sauvegarder"));
      else setMessage("Configuration sauvegardee pour ce serveur.");
    } catch (err) {
      setMessage("Erreur backend: " + err.message);
    }

    setLoadingSave(false);
  }

  async function testPanelChannel() {
    setMessage("");

    try {
      const res = await fetch("http://localhost:3001/api/discord/test-channel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelId: panelChannelId })
      });

      const data = await res.json();

      if (!data.ok) {
        setMessage(`TEST ERREUR [${data.step || "UNKNOWN"}] ${data.status || ""}: ${data.error || JSON.stringify(data.details || data)}`);
      } else {
        setMessage("TEST OK: le bot peut envoyer dans ce salon.");
      }
    } catch (err) {
      setMessage("Erreur backend test: " + err.message);
    }
  }

  async function sendPanel() {
    setLoadingPanel(true);
    setMessage("");

    try {
      const res = await fetch("http://localhost:3001/api/tickets/send-panel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guildId, panelChannelId })
      });

      const data = await res.json();

      if (!data.ok) setMessage("Erreur Discord: " + (data.error || "inconnue") + " | code=" + (data.discordCode || data.details?.code || "none") + " | details=" + JSON.stringify(data.details || data));
      else setMessage("Panel Discord envoye avec succes.");
    } catch (err) {
      setMessage("Erreur backend: " + err.message);
    }

    setLoadingPanel(false);
  }

  return (
    <Shell user={user}>
      <h1 className="text-5xl font-black">Tickets Manager</h1>
      <p className="text-zinc-400 mt-2">
        Serveur actif: {server?.selectedGuild?.name || guildId}
      </p>

      <div className="grid grid-cols-4 gap-5 mt-10">
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <h3 className="text-xl font-black">Raisons</h3>
          <p className="text-5xl font-black mt-4">{ticketReasons.length}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <h3 className="text-xl font-black">Rubriques</h3>
          <p className="text-5xl font-black mt-4">{ticketCategories.length}</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <h3 className="text-xl font-black">Transcripts</h3>
          <p className="text-5xl font-black mt-4">DM</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <h3 className="text-xl font-black">Staff ping</h3>
          <p className="text-3xl font-black mt-4">{staffRoleId ? "ON" : "OFF"}</p>
        </div>
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
        <h3 className="text-2xl font-black">Configuration generale</h3>

        <div className="grid grid-cols-2 gap-4 mt-5">
          <Field label="Titre du panel Discord" value={panelTitle} setValue={setPanelTitle} placeholder="Kaneki Bot - Panel Tickets" />
          <Field label="Description du panel" value={panelDescription} setValue={setPanelDescription} placeholder="Selectionne une raison..." />
          <Field label="ID categorie fallback" value={ticketCategoryId} setValue={setTicketCategoryId} placeholder="Categorie par defaut si aucune rubrique ne correspond" />
          <Field label="ID salon panel Discord" value={panelChannelId} setValue={setPanelChannelId} placeholder="Salon ou envoyer le panel" />
          <Field label="ID salon logs" value={logsChannelId} setValue={setLogsChannelId} placeholder="Salon logs tickets" />
          <Field label="ID role staff a notifier" value={staffRoleId} setValue={setStaffRoleId} placeholder="Role staff ping dans le ticket" />
        </div>
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-2xl font-black">Rubriques / categories Discord</h3>
            <p className="text-zinc-400 mt-1">Chaque rubrique correspond a une categorie Discord ou les tickets seront crees.</p>
          </div>
          <button onClick={addCategory} className="bg-indigo-600 hover:bg-indigo-500 px-5 py-3 rounded-xl font-bold">
            Ajouter une rubrique
          </button>
        </div>

        <div className="space-y-4 mt-6">
          {ticketCategories.map((cat, index) => (
            <div key={index} className="grid grid-cols-4 gap-3 bg-black border border-zinc-800 p-4 rounded-2xl">
              <input className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" value={cat.key || ""} onChange={(e) => updateCategory(index, "key", e.target.value)} placeholder="cle interne ex: support" />
              <input className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" value={cat.name || ""} onChange={(e) => updateCategory(index, "name", e.target.value)} placeholder="nom visible ex: Ticket Support" />
              <input className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" value={cat.categoryId || ""} onChange={(e) => updateCategory(index, "categoryId", e.target.value)} placeholder="ID categorie Discord" />
              <button onClick={() => removeCategory(index)} className="bg-red-600 hover:bg-red-500 p-3 rounded-xl font-bold">
                Supprimer
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-2xl font-black">Raisons de ticket</h3>
            <p className="text-zinc-400 mt-1">Associe chaque raison a une rubrique.</p>
          </div>
          <button onClick={addReason} className="bg-indigo-600 hover:bg-indigo-500 px-5 py-3 rounded-xl font-bold">
            Ajouter une raison
          </button>
        </div>

        <div className="space-y-4 mt-6">
          {ticketReasons.map((reason, index) => (
            <div key={index} className="bg-black border border-zinc-800 p-4 rounded-2xl">
              <div className="grid grid-cols-6 gap-3">
                <input className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" value={reason.emoji || ""} onChange={(e) => updateReason(index, "emoji", e.target.value)} placeholder="Emoji" />
                <input className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" value={reason.id || ""} onChange={(e) => updateReason(index, "id", e.target.value)} placeholder="ID interne" />
                <input className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" value={reason.label || ""} onChange={(e) => updateReason(index, "label", e.target.value)} placeholder="Nom visible" />
                <input className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" value={reason.description || ""} onChange={(e) => updateReason(index, "description", e.target.value)} placeholder="Pourquoi ouvrir ce ticket ?" />
                <select className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" value={reason.categoryKey || "support"} onChange={(e) => updateReason(index, "categoryKey", e.target.value)}>
                  {ticketCategories.map((cat) => (
                    <option key={cat.key} value={cat.key}>{cat.name || cat.key}</option>
                  ))}
                </select>
                <button onClick={() => removeReason(index)} className="bg-red-600 hover:bg-red-500 p-3 rounded-xl font-bold">
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4 mt-6">
          <button onClick={saveConfig} disabled={loadingSave} className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 p-4 rounded-xl font-bold">
            {loadingSave ? "Sauvegarde..." : "Sauvegarder"}
          </button>

          <button onClick={sendPanel} disabled={loadingPanel} className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 p-4 rounded-xl font-bold">
            {loadingPanel ? "Envoi..." : "Envoyer panel Discord"}
          </button>

          <button onClick={testPanelChannel} className="bg-yellow-500 hover:bg-yellow-400 text-black p-4 rounded-xl font-bold">
            Tester salon panel
          </button>
        </div>

        {message && (
          <div className="mt-5 bg-black border border-zinc-800 rounded-xl p-4">
            {message}
          </div>
        )}
      </div>
    </Shell>
  );
}

function Field({ label, value, setValue, placeholder }) {
  return (
    <div>
      <label className="text-sm text-zinc-400">{label}</label>
      <input value={value} onChange={(e) => setValue(e.target.value)} className="mt-2 w-full bg-black border border-zinc-800 p-4 rounded-xl outline-none focus:border-indigo-500" placeholder={placeholder} />
    </div>
  );
}

