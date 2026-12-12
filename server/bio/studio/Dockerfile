FROM python:3.13-slim-trixie
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 libstdc++6 ca-certificates && rm -rf /var/lib/apt/lists/* \
 && mkdir -p /data/store && chown 1000:1000 /data/store
ENV PYTHONDONTWRITEBYTECODE=1
USER 1000:1000
CMD ["python3","/app/studio.py"]
