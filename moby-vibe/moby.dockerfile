# syntax=docker/dockerfile:1
# Everything lives under /home/agent as regular files: Docker Cloud accepts
# a mixin only that way. Nothing is architecture specific, so it's staged on
# the builder's CPU.
FROM --platform=$BUILDPLATFORM alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf AS stage
# tools/gen.py --latest moves this to the newest commit of docker/skills.
ARG SKILLS_COMMIT=80c327c9d2303393b0604aa04a61bfe84bb0e739
ADD https://github.com/docker/skills.git#${SKILLS_COMMIT} /src
COPY register-docs.sh /out/home/agent/.local/share/moby/register-docs.sh
RUN set -eu; \
    dest=/out/home/agent/.local/share/moby; \
    cp -R /src/skills "$dest/skills"; \
    cp /src/LICENSE "$dest/skills/LICENSE"; \
    echo "$SKILLS_COMMIT" > "$dest/skills-commit"; \
    test -z "$(find /out -type l)"; \
    chmod -R u=rwX,go=rX /out; \
    chown -R 1000:1000 /out/home/agent; \
    chown 0:0 /out/home

FROM scratch
COPY --from=stage /out/ /
