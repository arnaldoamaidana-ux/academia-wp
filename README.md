# Academia WP

Sitio web de la Academia WP: landing page de la academia de pádel y **Comunidad WP** (presentaciones, tips, resultados de partidos con confirmación de rivales, ranking y medallas de logros).

Es un sitio estático (HTML, CSS y JavaScript sin compilación). La comunidad usa **Supabase** para el login y la base de datos, y el sitio se publica en **Vercel**. Ambos tienen plan gratuito.

## Archivos

| Archivo | Qué es |
| --- | --- |
| `index.html` | Landing y comunidad |
| `app.js` | Lógica de la comunidad: login, foro, partidos, ranking y medallas |
| `config.js` | URL y clave pública de Supabase (completar) |
| `supabase/schema.sql` | Tablas y reglas de seguridad de la base de datos |
| `img/` | Logo y fotos sacadas del PDF de la academia |

## Puesta en marcha (una sola vez)

### 1. Supabase (base de datos y login)
1. Entrá a [supabase.com](https://supabase.com), creá una cuenta y un proyecto nuevo (región: São Paulo es la más cercana).
2. En **SQL Editor → New query**, pegá todo el contenido de `supabase/schema.sql` y tocá **Run**.
3. En **Authentication → Sign In / Providers → Email**, dejá activado Email. Recomendado: desactivá **Confirm email** para que los alumnos entren apenas crean la cuenta (el correo gratuito de Supabase manda muy pocos mails por hora).
4. En **Project Settings → API** copiá la **Project URL** y la **anon public key** y pegalas en `config.js`.
5. Cuando tengas tu cuenta creada en la web, hacete administrador: en SQL Editor corré
   `insert into admins (usuario) select id from auth.users where email = 'TU_CORREO';`

### 2. Vercel (hosting)
1. Entrá a [vercel.com](https://vercel.com) con tu cuenta de GitHub.
2. **Add New → Project**, elegí el repositorio `academia-wp` y tocá **Deploy** (no hace falta cambiar nada).
3. Vercel te da un link tipo `academia-wp.vercel.app` para compartir. Cada cambio que se sube a GitHub se publica solo.
4. En Supabase, **Authentication → URL Configuration**, poné ese link como **Site URL**.

## Medallas
Bienvenido a WP, Networker, Profe en potencia, Tip estrella, Primer partido, Racha (3/5/10), Veterano (10/25/50/100), Socio fiel, Rosco, Juego limpio, Constancia y Top 3 del mes. Se calculan en `app.js` (lista `MEDALS`).
