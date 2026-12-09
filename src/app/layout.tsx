import type { Metadata } from "next";
import { ViewTransition } from "react";
import { Playfair_Display, Caveat_Brush, Nunito } from "next/font/google";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { MedirErrores } from "@/components/medir-errores";
import "./globals.css";

const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const caveat = Caveat_Brush({ subsets: ["latin"], weight: "400", variable: "--font-script", display: "swap" });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-ui", display: "swap" });

export const metadata: Metadata = {
  title: "DeepFlow | Grupo de conexión",
  description: "Conecta con Dios y con otros, cada vez más profundo.",
  icons: { icon: "/deepflowlogo-mini.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${playfair.variable} ${caveat.variable} ${nunito.variable}`}>
        {/* Al navegar entre páginas, la vieja se funde con la nueva (View Transitions). */}
        <ViewTransition name="page">{children}</ViewTransition>
        {/* Métricas anónimas, sin cookies ni localStorage: no requieren banner de consentimiento.
            Para seguir así: no enviar texto del usuario ni IDs propios que unan visitas de una misma persona.
            Vercel cuenta visitas por página; Umami, solo los eventos de la novena y el reto (lib/metricas.ts):
            `data-auto-track="false"` evita que también cuente las visitas.
            En `pnpm dev` ni se cargan, así nada depende de la red; y `data-domains` hace que Umami
            solo mida en el dominio real, no en las vistas previas. */}
        {process.env.NODE_ENV === "production" && (
          <>
            <Analytics />
            <Script
              src="https://cloud.umami.is/script.js"
              data-website-id="269e2cac-b613-459b-9cfe-53161a7b1356"
              data-domains="gcdeepflow.com,www.gcdeepflow.com"
              data-auto-track="false"
            />
            <MedirErrores />
          </>
        )}
      </body>
    </html>
  );
}
