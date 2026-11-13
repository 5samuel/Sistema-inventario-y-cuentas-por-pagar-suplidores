# ============================================================================
# MotechicoFarms — Imagen de producción (multi-stage)
# Etapa 1: build de la SPA con Node. Etapa 2: servir estáticos con nginx.
# ============================================================================

# ─── Etapa de build ─────────────────────────────────────────────────────────
FROM node:20-alpine AS build
WORKDIR /app

# Instala dependencias primero (mejor caché de capas).
COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps

# Copia el código y construye.
COPY . .
# Las variables VITE_ se inyectan en tiempo de build (ARG → ENV).
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_APP_ENV=production
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY \
    VITE_APP_ENV=$VITE_APP_ENV
RUN npm run build

# ─── Etapa de runtime ───────────────────────────────────────────────────────
FROM nginx:1.27-alpine AS runtime

# Config de nginx con fallback SPA y headers de seguridad.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copia el build.
COPY --from=build /app/dist /usr/share/nginx/html

# Usuario no-root para reducir superficie de ataque.
RUN chown -R nginx:nginx /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget --quiet --tries=1 --spider http://localhost:8080/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
