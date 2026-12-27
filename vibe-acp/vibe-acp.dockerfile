# syntax=docker/dockerfile:1
FROM scratch
COPY --chmod=0755 vibe_acp_cloud.py /usr/local/bin/vibe_acp_cloud.py
