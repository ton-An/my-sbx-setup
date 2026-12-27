# syntax=docker/dockerfile:1
FROM dhi.io/node:24-debian13-dev AS build
USER root
WORKDIR /opt/vibe-acp
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY wrapper.mjs ./
RUN apt-get update \
 && apt-get install -y --no-install-recommends patchelf \
 && rm -rf /var/lib/apt/lists/* \
 && mkdir -p /out/opt/vibe-acp/bin /out/opt/vibe-acp/lib \
 && cp /usr/bin/node /out/opt/vibe-acp/bin/node \
 && for library in libstdc++.so.6 libgcc_s.so.1; do \
      path=$(ldd /usr/bin/node | awk -v name="$library" '$1 == name {print $3}'); \
      if [ -n "$path" ]; then cp -L "$path" /out/opt/vibe-acp/lib/; fi; \
    done \
 && patchelf --set-rpath '$ORIGIN/../lib' /out/opt/vibe-acp/bin/node \
 && cp -a /opt/vibe-acp/node_modules /out/opt/vibe-acp/ \
 && cp package.json package-lock.json wrapper.mjs /out/opt/vibe-acp/ \
 && chown -R 0:0 /out

FROM scratch
COPY --from=build /out /
