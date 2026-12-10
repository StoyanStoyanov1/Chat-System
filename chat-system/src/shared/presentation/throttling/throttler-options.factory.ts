import type { ConfigService } from '@nestjs/config';
import type { ThrottlerModuleOptions } from '@nestjs/throttler';

import type { Env } from '../../../config/env.schema';
import { getThrottlePolicy, isAuthenticatedRequest, isHttpContext } from './throttle-policy';
import type { ExecutionContext } from '@nestjs/common';

function userTracker(request: Record<string, unknown>): string {
  const user = request.user as { sub?: unknown } | undefined;

  return typeof user?.sub === 'string' ? `user:${user.sub}` : `ip:${String(request.ip)}`;
}

export function createThrottlerOptions(config: ConfigService<Env, true>): ThrottlerModuleOptions {
  const ttl = config.get('THROTTLE_TTL_MS', { infer: true });

  return {
    skipIf: (context: ExecutionContext) => !isHttpContext(context),
    throttlers: [
      {
        name: 'default',
        ttl,
        limit: config.get('THROTTLE_LIMIT', { infer: true }),
        skipIf: (context) =>
          !isHttpContext(context) ||
          getThrottlePolicy(context) !== undefined ||
          isAuthenticatedRequest(context),
      },
      {
        name: 'auth',
        ttl,
        limit: config.get('THROTTLE_AUTH_LIMIT', { infer: true }),
        skipIf: (context) =>
          !isHttpContext(context) ||
          getThrottlePolicy(context) !== 'auth' ||
          isAuthenticatedRequest(context),
      },
      {
        name: 'messages',
        ttl,
        limit: config.get('THROTTLE_MESSAGES_LIMIT', { infer: true }),
        getTracker: userTracker,
        skipIf: (context) =>
          !isHttpContext(context) ||
          getThrottlePolicy(context) !== 'messages' ||
          !isAuthenticatedRequest(context),
      },
    ],
  };
}
