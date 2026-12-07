FROM node:22-alpine
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm ci
COPY apps/web apps/web
COPY packages/shared packages/shared
WORKDIR /workspace/apps/web
ARG NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
ARG NEXT_PUBLIC_GNO_CHAIN_ID=onyx-1
ARG NEXT_PUBLIC_GNO_RPC_URL=https://rpc.onyx.testnets.gno.land:443
ARG NEXT_PUBLIC_GNO_REALM_PATH=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_GNO_CHAIN_ID=$NEXT_PUBLIC_GNO_CHAIN_ID
ENV NEXT_PUBLIC_GNO_RPC_URL=$NEXT_PUBLIC_GNO_RPC_URL
ENV NEXT_PUBLIC_GNO_REALM_PATH=$NEXT_PUBLIC_GNO_REALM_PATH
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "start"]
