# The image is built from a clean checkout of the commit, never from a working tree:
#   git archive HEAD | docker build -f packages/docs-site/Dockerfile -
FROM node:26.14.0-trixie AS build
WORKDIR /repository
RUN npm install -g pnpm@12.23.0 --no-fund
COPY . .
RUN pnpm install --frozen-lockfile --filter @keelwerk/docs-site --ignore-scripts
RUN pnpm docs:build && node packages/docs-site/src/bin/check-docs.ts --built

FROM nginxinc/nginx-unprivileged:1.30.6-alpine AS serve
COPY packages/docs-site/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repository/packages/docs-site/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
