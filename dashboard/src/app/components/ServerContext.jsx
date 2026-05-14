"use client";

import { createContext, useContext, useEffect, useState } from "react";

const ServerContext = createContext(null);

export function ServerProvider({ children }) {
  const [guilds, setGuilds] = useState([]);
  const [selectedGuildId, setSelectedGuildId] = useState("");
  const [loadingGuilds, setLoadingGuilds] = useState(true);

  async function loadGuilds() {
    setLoadingGuilds(true);

    try {
      const saved = localStorage.getItem("kaneki_selected_guild");

      const res = await fetch("http://localhost:3001/api/guilds", {
        credentials: "include"
      });

      const data = await res.json();

      setGuilds(data || []);

      if (saved && data.some((g) => g.id === saved)) {
        setSelectedGuildId(saved);
      } else if (data && data[0]) {
        setSelectedGuildId(data[0].id);
        localStorage.setItem("kaneki_selected_guild", data[0].id);
      }
    } catch {
      setGuilds([]);
    }

    setLoadingGuilds(false);
  }

  useEffect(() => {
    loadGuilds();
  }, []);

  function selectGuild(id) {
    setSelectedGuildId(id);
    localStorage.setItem("kaneki_selected_guild", id);
  }

  const selectedGuild = guilds.find((g) => g.id === selectedGuildId) || null;

  return (
    <ServerContext.Provider value={{ guilds, selectedGuild, selectedGuildId, selectGuild, loadingGuilds, loadGuilds }}>
      {children}
    </ServerContext.Provider>
  );
}

export function useServer() {
  return useContext(ServerContext);
}
