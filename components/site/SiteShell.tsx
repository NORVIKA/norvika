import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

/**
 * Entete + pied de page du site, pour les pages qui ne viennent pas de la
 * maquette (contact, bienvenue, politique, 404). Les pages de la maquette
 * posent elles-memes leur SiteHeader/SiteFooter, comme dans l'export.
 */
export function SiteShell({ children, sansContact, sansVerificateur }: { children: ReactNode; sansContact?: boolean; sansVerificateur?: boolean }) {
  return (
    <div style={{ background: "#fff" }}>
      <SiteHeader sansVerificateur={sansVerificateur} />
      <main id="contenu">{children}</main>
      <SiteFooter sansContact={sansContact} sansVerificateur={sansVerificateur} />
    </div>
  );
}
