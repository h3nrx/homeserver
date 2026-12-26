# The official BeamMP server binary. No image is published for it, so it gets
# built here: pinned version, checked against the checksum of the release.
FROM ubuntu:24.04
ARG BEAMMP_VERSION=v3.9.3
RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends ca-certificates curl liblua5.3-0 tzdata; \
    case "$(dpkg --print-architecture)" in \
      amd64) file=x86_64 sum=7de765ccbb9c2ae685c5394c70518a1a948801fb488ea419150fb54f5b41bd0b ;; \
      arm64) file=arm64 sum=82e66fff67936a081f05995bade42f29558753b5a98e953a50890afd17f04c9b ;; \
      *) echo "BeamMP has no build for this processor." >&2; exit 1 ;; \
    esac; \
    curl -fsSL --retry 3 -o /usr/local/bin/BeamMP-Server \
      "https://github.com/BeamMP/BeamMP-Server/releases/download/$BEAMMP_VERSION/BeamMP-Server.ubuntu.24.04.$file"; \
    echo "$sum  /usr/local/bin/BeamMP-Server" | sha256sum -c -; \
    chmod 755 /usr/local/bin/BeamMP-Server; \
    apt-get purge -y --auto-remove curl; \
    rm -rf /var/lib/apt/lists/*
USER 1000:1000
WORKDIR /data
CMD ["/bin/bash", "/boot.sh"]
