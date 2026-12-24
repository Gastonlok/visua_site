# Passage de Neon à Supabase

Le site reste en PostgreSQL : seules les variables de connexion changent.

## 1. Créer le projet
- Région **Central EU (Frankfurt)**, offre Free.
- Désactiver **Data API** : le site se connecte directement à PostgreSQL et n'en a pas besoin.
- Dans **Connect**, copier l'URL **Transaction pooler** (port 6543), adaptée à Vercel.
- Dans **Database Settings > SSL**, télécharger le certificat et le placer dans `sources/supabase-ca.crt`.

Mettre l'URL, avec son mot de passe, dans `sources/.env.supabase.local` (fichier exclu de Git) :

    TARGET_DATABASE_URL=postgresql://...

## 2. Copier les données
La base Neon doit être de nouveau accessible. Suspendre les modifications dans l'administration pendant la copie.

1. `pnpm db:migrate`, avec `DATABASE_URL` = URL Supabase et `DATABASE_CA_CERT` = contenu du certificat.
2. `pnpm db:copy`, avec `SOURCE_DATABASE_URL` = URL Neon de production, `TARGET_DATABASE_URL` = URL Supabase et `DATABASE_CA_CERT_FILE=supabase-ca.crt`.

La copie ne modifie pas Neon, refuse une cible non vide, compare chaque table et annule tout en cas d'écart. Elle s'arrête au-delà de 450 Mo, car l'offre gratuite est limitée à 500 Mo. Elle active aussi RLS sur les tables pour les fermer à l'API publique de Supabase.

## 3. Basculer Vercel
Remplacer `DATABASE_URL`, ajouter `DATABASE_CA_CERT` (contenu du certificat), garder le même `AUTH_SECRET`, puis redéployer. Conserver Neon quelques jours pour un retour arrière.

## Cache public
Les lectures publiques sont partagées pendant une heure (`lib/public-cache.ts`). Les changements faits dans l'administration sont visibles immédiatement ; une modification directe en SQL peut attendre une heure.
