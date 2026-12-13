FROM node:24-alpine
WORKDIR /app
COPY skills/art-ui/scripts/registry.mjs skills/art-ui/scripts/visual.mjs ./
RUN mkdir /data && chown node:node /data
USER node
ENV HOST=0.0.0.0 PORT=4317 ART_UI_REGISTRY_DB=/data/registry.sqlite
EXPOSE 4317
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["node", "registry.mjs"]
