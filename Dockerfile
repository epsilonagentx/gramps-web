# Bakes the built frontend into a backend image, which then serves both from one
# container. `npm run build` has to have run first: dist/ is gitignored and is
# only copied here, never built here.
#
# The base tag is the backend version, so pin it to build against a specific
# release:
#   docker build --build-arg BASE_IMAGE=ghcr.io/gramps-project/grampsweb:26.8.0 .
# The base is multi-arch, so the architecture follows whoever runs the build —
# build on the machine that will run the image.
ARG BASE_IMAGE=dmstraub/gramps-webapi:latest
FROM ${BASE_IMAGE}
COPY dist /app/static
LABEL org.opencontainers.image.source="https://github.com/gramps-project/gramps-web"
