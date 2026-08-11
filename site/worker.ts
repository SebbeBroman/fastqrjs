type Env = {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  DEPLOY_HOOK_URL?: string;
};

type WorkerContext = {
  waitUntil(promise: Promise<unknown>): void;
};

async function triggerRebuild(env: Env): Promise<void> {
  if (!env.DEPLOY_HOOK_URL) {
    throw new Error("DEPLOY_HOOK_URL is not configured");
  }

  const response = await fetch(env.DEPLOY_HOOK_URL, { method: "POST" });
  if (!response.ok) {
    throw new Error(`Deploy Hook returned ${response.status}`);
  }
}

export default {
  // Matching static assets are served before this handler. This preserves a
  // normal 404 response for unmatched URLs without turning the site into an SPA.
  fetch(request: Request, env: Env): Promise<Response> {
    return env.ASSETS.fetch(request);
  },

  scheduled(
    _controller: unknown,
    env: Env,
    context: WorkerContext,
  ): void {
    context.waitUntil(triggerRebuild(env));
  },
};
