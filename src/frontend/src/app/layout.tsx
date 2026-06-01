import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/auth";
import Gate from "@/components/Gate";

export const metadata: Metadata = {
  title: "Dama Evidence",
  description: "Intelligent platform for systematic reviews and evidence synthesis.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full" suppressHydrationWarning>
      <head>
        {/* Aplica o tema salvo antes da pintura (evita flash). Padrão: escuro. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('dama_theme')||'dark';document.documentElement.setAttribute('data-theme',t);}catch(e){}})();",
          }}
        />
      </head>
      <body className="h-full overflow-hidden">
        <Gate>
          <AuthProvider>{children}</AuthProvider>
        </Gate>
      </body>
    </html>
  );
}
