// Forwards every /api/* request to the ok-home-api Python Worker (bound as API).
export const onRequest = (context) => context.env.API.fetch(context.request);
