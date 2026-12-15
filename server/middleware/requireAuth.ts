import { getAuth } from "../auth";
import { UnauthorizedError } from "../errors/AppError";

import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../types";

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const session = await getAuth().api.getSession({
    headers: c.req.raw.headers,
  });

  if (!session?.user) {
    throw new UnauthorizedError();
  }

  c.set("user", {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image,
  });

  await next();
};
