# Radar de Remates

Panel en Next.js (App Router) para lotes de remate. La app de ventas sigue en la raíz del repositorio (`npm run dev`). Este panel se abre con:

```sh
npm run dev:radar
```

Usa solo su proyecto de Supabase. Copia `.env.example` a `.env.local` en esta carpeta y completa:

- `NEXT_PUBLIC_RADAR_SUPABASE_URL`
- `NEXT_PUBLIC_RADAR_SUPABASE_ANON_KEY`

`.env.local` no se sube a git. El panel no lee `SUPABASE_URL`, las variables `VITE_` ni ningún otro entorno de la app de ventas. Si esas dos variables no están, la pantalla lo dice y no llama a ninguna base.

La pantalla lee `lots` junto con `auction_houses`, filtra en el navegador y abre un cuadro para crear y editar `saved_alerts`. Si una tabla no está en la base de Radar, el panel lo dice y no inventa columnas.
