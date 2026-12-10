# The source of the web server image in this repository: Dependabot moves the minor and patch
# releases, a new major is a hand edit of this line. `pnpm pins` copies it where it is used.
FROM nginxinc/nginx-unprivileged:1.31.7-alpine
