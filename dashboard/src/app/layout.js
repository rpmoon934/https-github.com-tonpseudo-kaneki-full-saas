import "./globals.css";
import { ServerProvider } from "./components/ServerContext";

export const metadata = {
  title: "Kaneki Bot Dashboard",
  description: "Kaneki Bot SaaS Panel",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>
        <ServerProvider>
          {children}
        </ServerProvider>
      </body>
    </html>
  );
}
