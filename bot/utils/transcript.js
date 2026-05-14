function htmlEscape(str = "") {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;"
  }[m]));
}

async function createTranscript(channel) {
  const messages = await channel.messages.fetch({ limit: 100 });

  let html = `
<html>
<head>
<meta charset="utf-8" />
<title>Transcript ${htmlEscape(channel.name)}</title>
<style>
body { background:#111827; color:white; font-family:Arial; padding:20px; }
.msg { background:#1f2937; padding:10px; margin:8px 0; border-radius:8px; }
.author { color:#60a5fa; font-weight:bold; }
.date { color:#9ca3af; font-size:12px; }
</style>
</head>
<body>
<h1>Transcript - ${htmlEscape(channel.name)}</h1>
`;

  messages.reverse().forEach((msg) => {
    html += `<div class="msg">
<span class="author">${htmlEscape(msg.author.tag)}</span>
<span class="date">${new Date(msg.createdTimestamp).toLocaleString()}</span>
<br>${htmlEscape(msg.content || "[embed/file]")}
</div>`;
  });

  html += "</body></html>";
  return Buffer.from(html, "utf8");
}

module.exports = { createTranscript };
