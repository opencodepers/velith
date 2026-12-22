# Build the Velith chat server, then copy the native binary into a small image.
#
# From the repository root:
#   docker build -f deploy/Dockerfile -t velith-chat .
#   docker run --rm -p 8787:8787 -v velith-chat-data:/data velith-chat
#
# Open http://localhost:8787/ and send traffic to ws://localhost:8787/ws.
# History survives a container restart while the named volume is kept.

FROM node:24-bookworm AS build
RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc libc6-dev \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY compiler/package.json compiler/package-lock.json ./compiler/
RUN npm ci --prefix compiler
COPY compiler ./compiler
COPY stdlib ./stdlib
COPY examples/chat-server ./examples/chat-server
RUN node compiler/src/cli.ts build examples/chat-server/main.vel -o /out/velith-chat

FROM debian:bookworm-slim
RUN useradd --system --no-create-home --shell /usr/sbin/nologin --uid 10001 velith \
    && mkdir -p /data \
    && chown velith:velith /data
COPY --from=build /out/velith-chat /usr/local/bin/velith-chat
USER velith
EXPOSE 8787
VOLUME ["/data"]
ENTRYPOINT ["/usr/local/bin/velith-chat"]
CMD ["--port", "8787", "--data", "/data"]
